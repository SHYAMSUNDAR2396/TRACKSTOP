package com.trackstop

import java.nio.ByteBuffer

data class ParsedPacket(
  val sourceUid: Int,
  val destIp: String,
  val destPort: Int,
  val dnsQuery: String?,
  val rawBytes: ByteArray,
)

object PacketParser {
  fun parse(buffer: ByteBuffer, length: Int): ParsedPacket? {
    if (length < 20) {
      return null
    }

    val rawBytes = ByteArray(length)
    val source = buffer.array()
    System.arraycopy(source, 0, rawBytes, 0, length)

    val version = (rawBytes[0].toInt() ushr 4)
    if (version != 4) {
      return null
    }

    val ihl = (rawBytes[0].toInt() and 0x0F) * 4
    if (ihl < 20 || length < ihl + 4) {
      return null
    }

    val protocol = rawBytes[9].toInt() and 0xFF

    val destIp = listOf(
      rawBytes[16].toInt() and 0xFF,
      rawBytes[17].toInt() and 0xFF,
      rawBytes[18].toInt() and 0xFF,
      rawBytes[19].toInt() and 0xFF,
    ).joinToString(".")

    val transportOffset = ihl
    val destPort =
      ((rawBytes[transportOffset].toInt() and 0xFF) shl 8) or
        (rawBytes[transportOffset + 1].toInt() and 0xFF)

    val actualDstPort =
      ((rawBytes[transportOffset + 2].toInt() and 0xFF) shl 8) or
        (rawBytes[transportOffset + 3].toInt() and 0xFF)

    val dnsQuery = if (protocol == 17 && (destPort == 53 || actualDstPort == 53)) {
      parseDnsQname(rawBytes, ihl + 8 + 12)
    } else {
      null
    }

    return ParsedPacket(
      sourceUid = -1,
      destIp = destIp,
      destPort = destPort,
      dnsQuery = dnsQuery,
      rawBytes = rawBytes,
    )
  }

  private fun parseDnsQname(bytes: ByteArray, start: Int): String? {
    return try {
      if (start < 0 || start >= bytes.size) {
        return null
      }

      val labels = mutableListOf<String>()
      var index = start

      while (index < bytes.size) {
        val labelLength = bytes[index].toInt() and 0xFF
        index += 1

        if (labelLength == 0) {
          return if (labels.isEmpty()) null else labels.joinToString(".")
        }

        if (labelLength > 63 || index + labelLength > bytes.size) {
          return null
        }

        val label = String(bytes, index, labelLength, Charsets.UTF_8)
        if (label.isEmpty()) {
          return null
        }
        labels.add(label)
        index += labelLength
      }

      null
    } catch (_: Exception) {
      null
    }
  }
}
