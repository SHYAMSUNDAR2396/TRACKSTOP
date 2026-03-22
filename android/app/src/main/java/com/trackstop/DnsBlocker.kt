package com.trackstop

object DnsBlocker {
  fun craftNxdomainResponse(queryDnsPayload: ByteArray): ByteArray {
    val response = queryDnsPayload.copyOf()
    if (response.size < 12) {
      return response
    }

    response[2] = 0x81.toByte()
    response[3] = 0x83.toByte()

    for (index in 6..11) {
      response[index] = 0x00
    }

    return response
  }

  fun wrapInUdpIp(
    dnsPayload: ByteArray,
    srcIp: ByteArray,
    dstIp: ByteArray,
    srcPort: Int,
    dstPort: Int,
  ): ByteArray {
    val ipHeaderLength = 20
    val udpHeaderLength = 8
    val totalLength = ipHeaderLength + udpHeaderLength + dnsPayload.size

    val packet = ByteArray(totalLength)

    packet[0] = 0x45.toByte()
    packet[1] = 0x00
    packet[2] = ((totalLength ushr 8) and 0xFF).toByte()
    packet[3] = (totalLength and 0xFF).toByte()
    packet[4] = 0x00
    packet[5] = 0x00
    packet[6] = 0x00
    packet[7] = 0x00
    packet[8] = 64.toByte()
    packet[9] = 17.toByte()
    packet[10] = 0x00
    packet[11] = 0x00

    System.arraycopy(srcIp, 0, packet, 12, 4)
    System.arraycopy(dstIp, 0, packet, 16, 4)

    val udpOffset = ipHeaderLength
    packet[udpOffset] = ((srcPort ushr 8) and 0xFF).toByte()
    packet[udpOffset + 1] = (srcPort and 0xFF).toByte()
    packet[udpOffset + 2] = ((dstPort ushr 8) and 0xFF).toByte()
    packet[udpOffset + 3] = (dstPort and 0xFF).toByte()

    val udpLength = udpHeaderLength + dnsPayload.size
    packet[udpOffset + 4] = ((udpLength ushr 8) and 0xFF).toByte()
    packet[udpOffset + 5] = (udpLength and 0xFF).toByte()
    packet[udpOffset + 6] = 0x00
    packet[udpOffset + 7] = 0x00

    System.arraycopy(dnsPayload, 0, packet, udpOffset + udpHeaderLength, dnsPayload.size)

    setChecksum(packet, 0, ipHeaderLength)

    return packet
  }

  private fun setChecksum(buf: ByteArray, offset: Int, length: Int) {
    var sum = 0L
    var index = offset

    buf[offset + 10] = 0x00
    buf[offset + 11] = 0x00

    while (index < offset + length) {
      val high = buf[index].toInt() and 0xFF
      val low = if (index + 1 < offset + length) buf[index + 1].toInt() and 0xFF else 0
      sum += ((high shl 8) or low).toLong()
      while ((sum and 0xFFFF0000L) != 0L) {
        sum = (sum and 0xFFFFL) + (sum ushr 16)
      }
      index += 2
    }

    val checksum = sum.inv().toInt() and 0xFFFF
    buf[offset + 10] = ((checksum ushr 8) and 0xFF).toByte()
    buf[offset + 11] = (checksum and 0xFF).toByte()
  }
}
