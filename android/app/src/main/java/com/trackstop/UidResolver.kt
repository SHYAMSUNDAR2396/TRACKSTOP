package com.trackstop

import android.content.Context
import java.io.File

class UidResolver(private val context: Context) {
  private val cache: MutableMap<Int, String> = mutableMapOf()

  fun resolve(uid: Int): String {
    if (uid <= 0) {
      return "System"
    }

    cache[uid]?.let { return it }

    val resolved = try {
      val packageManager = context.packageManager
      val packages = packageManager.getPackagesForUid(uid)
      if (packages.isNullOrEmpty()) {
        "Unknown (UID $uid)"
      } else {
        val packageName = packages.first()
        val appInfo = packageManager.getApplicationInfo(packageName, 0)
        packageManager.getApplicationLabel(appInfo).toString()
      }
    } catch (_: Exception) {
      "Unknown (UID $uid)"
    }

    cache[uid] = resolved
    return resolved
  }

  fun uidFromUdpPort(srcPort: Int): Int {
    val targetHexPort = srcPort.toString(16).uppercase().padStart(4, '0')
    val procFiles = listOf("/proc/net/udp", "/proc/net/udp6")

    for (path in procFiles) {
      val file = File(path)
      if (!file.exists()) {
        continue
      }

      val lines = try {
        file.readLines()
      } catch (_: Exception) {
        emptyList()
      }

      for (line in lines.drop(1)) {
        val parts = line.trim().split(Regex("\\s+"))
        if (parts.size <= 7) {
          continue
        }

        val localAddress = parts[1]
        val portHex = localAddress.substringAfter(':', missingDelimiterValue = "")
        if (!portHex.equals(targetHexPort, ignoreCase = true)) {
          continue
        }

        val uid = parts[7].toIntOrNull() ?: continue
        return uid
      }
    }

    return -1
  }
}
