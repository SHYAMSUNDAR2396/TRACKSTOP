package com.trackstop

import android.app.Activity
import android.content.Intent
import android.net.VpnService
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File

class VpnModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  init {
    instance = this
  }

  override fun getName(): String = "VpnModule"

  @ReactMethod
  fun startVpn(promise: Promise) {
    try {
      val prepareIntent = VpnService.prepare(reactContext)
      if (prepareIntent != null) {
        val activity: Activity? = reactApplicationContext.currentActivity
        if (activity == null) {
          promise.reject("VPN_ERROR", "Current activity is null")
          return
        }
        @Suppress("DEPRECATION")
        activity.startActivityForResult(prepareIntent, VPN_REQUEST_CODE)
        promise.resolve("permission_requested")
      } else {
        startVpnService()
        promise.resolve("started")
      }
    } catch (error: Exception) {
      promise.reject("VPN_ERROR", error)
    }
  }

  @ReactMethod
  fun stopVpn(promise: Promise) {
    try {
      val intent = Intent(reactContext, TrackStopVpnService::class.java).apply {
        action = "STOP"
      }
      reactContext.startService(intent)
      promise.resolve("stopped")
    } catch (error: Exception) {
      promise.reject("VPN_ERROR", error)
    }
  }

  @ReactMethod
  fun getTrackerLog(promise: Promise) {
    try {
      val trackerArray = Arguments.createArray()
      val snapshot = TrackStopVpnService.trackerLog.toList()

      snapshot.forEach { hit ->
        val hitMap = Arguments.createMap().apply {
          putString("appName", hit.appName)
          putString("domain", hit.domain)
          putString("category", hit.category)
          putString("owner", hit.owner)
          putString("description", hit.description)
          putDouble("timestamp", hit.timestamp.toDouble())
          putBoolean("blocked", hit.blocked)
        }
        trackerArray.pushMap(hitMap)
      }

      promise.resolve(trackerArray)
    } catch (error: Exception) {
      promise.reject("VPN_ERROR", error)
    }
  }

  @ReactMethod
  fun clearLog(promise: Promise) {
    try {
      TrackStopVpnService.trackerLog.clear()
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("VPN_ERROR", error)
    }
  }

  @ReactMethod
  fun exportBlocklist(promise: Promise) {
    try {
      val blockedDomains = TrackStopVpnService.trackerLog
        .asSequence()
        .filter { it.blocked }
        .map { it.domain.trim() }
        .filter { it.isNotEmpty() }
        .toSet()

      val blocklistFile = File(reactContext.cacheDir, "trackstop-blocklist.txt")
      val content = blockedDomains.joinToString(separator = "\n") { domain ->
        "0.0.0.0 $domain"
      }
      blocklistFile.writeText(content)

      promise.resolve(blocklistFile.absolutePath)
    } catch (error: Exception) {
      promise.reject("VPN_ERROR", error)
    }
  }

  fun emitTrackerDetected(hit: TrackerHit) {
    val params = Arguments.createMap().apply {
      putString("appName", hit.appName)
      putString("domain", hit.domain)
      putString("category", hit.category)
      putString("owner", hit.owner)
      putString("description", hit.description)
      putDouble("timestamp", hit.timestamp.toDouble())
      putBoolean("blocked", hit.blocked)
    }

    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("onTrackerDetected", params)
  }

  private fun startVpnService() {
    val intent = Intent(reactContext, TrackStopVpnService::class.java).apply {
      action = "START"
    }
    ContextCompat.startForegroundService(reactContext, intent)
  }

  companion object {
    const val VPN_REQUEST_CODE = 1001
    var instance: VpnModule? = null
  }
}
