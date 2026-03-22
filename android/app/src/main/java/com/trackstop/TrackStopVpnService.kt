package com.trackstop

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.nio.ByteBuffer
import java.util.Collections
import kotlin.coroutines.coroutineContext

data class TrackerHit(
  val appName: String,
  val domain: String,
  val category: String,
  val owner: String,
  val description: String,
  val timestamp: Long,
  val blocked: Boolean,
)

class TrackStopVpnService : VpnService() {
  companion object {
    val trackerLog = Collections.synchronizedList(mutableListOf<TrackerHit>())
    var isRunning = false
  }

  lateinit var db: TrackerDatabase
  lateinit var uidResolver: UidResolver
  var vpnInterface: ParcelFileDescriptor? = null
  var serviceJob: Job? = null

  private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

  override fun onCreate() {
    super.onCreate()
    db = TrackerDatabase.get(this)
    uidResolver = UidResolver(this)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    return when (intent?.action) {
      "STOP" -> {
        stopVpn()
        START_NOT_STICKY
      }
      "START", null -> {
        if (!isRunning) {
          startVpn()
        }
        START_STICKY
      }
      else -> START_STICKY
    }
  }

  private fun startVpn() {
    try {
      val builder = Builder()
        .addAddress("10.0.0.2", 32)
        .addDnsServer("10.0.0.1")
        .addRoute("0.0.0.0", 0)
        .setSession("TrackStop")
        .setBlocking(true)

      vpnInterface = builder.establish()
      if (vpnInterface == null) {
        return
      }

      isRunning = true
      showNotification()

      serviceJob?.cancel()
      serviceJob = serviceScope.launch {
        packetLoop()
      }
    } catch (_: Exception) {
    }
  }

  private suspend fun packetLoop() {
    val fd = vpnInterface?.fileDescriptor ?: return
    val input = FileInputStream(fd)
    val output = FileOutputStream(fd)
    val buffer = ByteBuffer.allocate(32767)

    while (isRunning && coroutineContext.isActive) {
      try {
        val length = input.read(buffer.array())
        if (length <= 0) {
          continue
        }

        val parsed = PacketParser.parse(buffer, length) ?: continue

        if (parsed.dnsQuery != null) {
          val domain = parsed.dnsQuery.lowercase()
          val tracker = findTracker(domain)

          if (tracker != null) {
            val ipHeaderLength = (parsed.rawBytes[0].toInt() and 0x0F) * 4
            if (length < ipHeaderLength + 8) {
              continue
            }

            val srcPort = ((parsed.rawBytes[ipHeaderLength].toInt() and 0xFF) shl 8) or
              (parsed.rawBytes[ipHeaderLength + 1].toInt() and 0xFF)
            val dstPort = ((parsed.rawBytes[ipHeaderLength + 2].toInt() and 0xFF) shl 8) or
              (parsed.rawBytes[ipHeaderLength + 3].toInt() and 0xFF)

            val uid = uidResolver.uidFromUdpPort(srcPort)
            val appName = uidResolver.resolve(uid)

            val hit = TrackerHit(
              appName = appName,
              domain = domain,
              category = tracker.category,
              owner = tracker.owner,
              description = tracker.description,
              timestamp = System.currentTimeMillis(),
              blocked = true,
            )

            trackerLog.add(hit)
            VpnModule.instance?.emitTrackerDetected(hit)

            val dnsOffset = ipHeaderLength + 8
            if (dnsOffset >= length) {
              continue
            }

            val dnsQueryPayload = parsed.rawBytes.copyOfRange(dnsOffset, length)
            val nxdomainPayload = DnsBlocker.craftNxdomainResponse(dnsQueryPayload)

            val srcIp = parsed.rawBytes.copyOfRange(12, 16)
            val dstIp = parsed.rawBytes.copyOfRange(16, 20)

            val response = DnsBlocker.wrapInUdpIp(
              dnsPayload = nxdomainPayload,
              srcIp = dstIp,
              dstIp = srcIp,
              srcPort = dstPort,
              dstPort = srcPort,
            )
            output.write(response)
            continue
          }
        }

        forwardPacket(parsed.rawBytes, length)
      } catch (_: Exception) {
      } finally {
        buffer.clear()
      }
    }
  }

  private fun forwardPacket(bytes: ByteArray, length: Int) {
    try {
      if (length < 28) {
        return
      }

      val version = (bytes[0].toInt() ushr 4)
      if (version != 4) {
        return
      }

      val ihl = (bytes[0].toInt() and 0x0F) * 4
      if (length < ihl + 8) {
        return
      }

      val protocol = bytes[9].toInt() and 0xFF
      if (protocol != 17) {
        return
      }

      val dstIp = byteArrayOf(bytes[16], bytes[17], bytes[18], bytes[19])
      val destAddress = InetAddress.getByAddress(dstIp)

      val dstPort = ((bytes[ihl + 2].toInt() and 0xFF) shl 8) or
        (bytes[ihl + 3].toInt() and 0xFF)

      val udpPayloadOffset = ihl + 8
      if (udpPayloadOffset >= length) {
        return
      }

      val payload = bytes.copyOfRange(udpPayloadOffset, length)

      DatagramSocket().use { socket ->
        protect(socket)
        val packet = DatagramPacket(payload, payload.size, destAddress, dstPort)
        socket.send(packet)
      }
    } catch (_: Exception) {
    }
  }

  private fun stopVpn() {
    isRunning = false
    serviceJob?.cancel()
    serviceJob = null

    try {
      vpnInterface?.close()
    } catch (_: Exception) {
    }
    vpnInterface = null

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    stopSelf()
  }

  private fun showNotification() {
    val channelId = "trackstop_vpn_channel"
    val manager = getSystemService(NotificationManager::class.java)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        channelId,
        "TrackStop VPN",
        NotificationManager.IMPORTANCE_LOW,
      )
      manager.createNotificationChannel(channel)
    }

    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
    val contentIntent = PendingIntent.getActivity(
      this,
      0,
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    val notification: Notification = Notification.Builder(this, channelId)
      .setContentTitle("TrackStop is active")
      .setContentText("Monitoring tracker traffic")
      .setSmallIcon(android.R.drawable.stat_sys_warning)
      .setOngoing(true)
      .setContentIntent(contentIntent)
      .build()

    startForeground(1001, notification)
  }

  override fun onDestroy() {
    stopVpn()
    serviceScope.cancel()
    super.onDestroy()
  }

  private suspend fun findTracker(domain: String): TrackerEntity? {
    return try {
      val dao = db.trackerDao()
      dao.findExact(domain) ?: dao.findByParent(domain)
    } catch (_: Exception) {
      null
    }
  }
}
