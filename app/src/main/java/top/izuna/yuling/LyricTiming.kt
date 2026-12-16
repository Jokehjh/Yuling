package top.izuna.yuling

import kotlin.math.max

/** 一个词（或一个字）的文字与起止毫秒。 */
internal data class TimedWord(val text: String, var a: Long, var b: Long)

/**
 * 词的起止时间规整。四条硬约束，都是为了「不漏词、不串句、卡上点」：
 *
 * 1. 起点单调不减 —— 引擎按起点找当前词，起点回退会让整句错位、后面的词永远等不到；
 * 2. 结束不越过行尾 —— 旧逻辑给每个词强塞 60ms 保底，一句 20 字的快歌就能把后半句推到下一句里去，
 *    看起来就是「后半句没了」「词跑到下一句上」；
 * 3. 时间不够就摊薄（最短 1ms），绝不把词挤出行外；
 * 4. 一整块没词级时间的字（纯 LRC 的歌常见）要按字摊开，否则整句会在句首一起亮、后面干等。
 */
internal object LyricTiming {
    fun normalize(words: List<TimedWord>, start: Long, end: Long): List<TimedWord> {
        val spans = expand(words)
        if (spans.isEmpty()) return spans
        val count = spans.size
        val lineEnd = max(end, start + count)
        var previous = start
        for ((index, word) in spans.withIndex()) {
            // 给后面每个词至少留 1ms，保证还在这一行里
            val latest = max(previous, lineEnd - (count - index) + 1)
            word.a = word.a.coerceIn(previous, latest)
            word.b = max(word.b, word.a + 1).coerceAtMost(max(word.a + 1, lineEnd))
            previous = word.a
        }
        return spans
    }

    /**
     * 把「一大块字只有起止时间」的块按字/词摊开。
     * 中文逐字、带空格的拉丁按词，整块拉丁单词保持原样（英文词中间断开更难看）。
     *
     * 只拆三字及以上的整块：一到两个字的块本来就是词级时间戳（逐词歌词就是这种粒度），
     * 拆开反而把真正的「词」打散了。
     */
    private fun expand(words: List<TimedWord>): List<TimedWord> {
        val out = ArrayList<TimedWord>(words.size)
        for (word in words) {
            val pieces = piecesOf(word.text)
            if (pieces.size < 3) {
                out += word
                continue
            }
            val span = (word.b - word.a).coerceAtLeast(pieces.size.toLong())
            val step = span / pieces.size
            var at = word.a
            for (piece in pieces) {
                out += TimedWord(piece, at, at + step)
                at += step
            }
        }
        return out
    }

    private fun piecesOf(text: String): List<String> {
        if (text.length <= 1) return listOf(text)
        val cjk = text.any { it.code >= 0x2E80 }
        if (!cjk) {
            // 拉丁：只在有空格时按词切，单词本身不动
            if (!text.any { it == ' ' || it == '\u3000' || it == '\t' }) return listOf(text)
            val parts = text.split(' ').filter { it.isNotEmpty() }
            return if (parts.size <= 1) listOf(text) else parts
        }
        // 中文：逐码点切开，标点跟着前一个字走，别自己单独闪一下
        val points = ArrayList<String>()
        var index = 0
        while (index < text.length) {
            val code = text.codePointAt(index)
            val piece = String(Character.toChars(code))
            index += Character.charCount(code)
            if (points.isNotEmpty() && piece.isPunctuation()) {
                points[points.lastIndex] += piece
            } else {
                points += piece
            }
        }
        return points
    }

    private fun String.isPunctuation(): Boolean {
        if (isEmpty()) return false
        val type = Character.getType(codePointAt(0))
        return type == Character.OTHER_PUNCTUATION.toInt() ||
            type == Character.START_PUNCTUATION.toInt() ||
            type == Character.END_PUNCTUATION.toInt() ||
            type == Character.INITIAL_QUOTE_PUNCTUATION.toInt() ||
            type == Character.FINAL_QUOTE_PUNCTUATION.toInt()
    }
}
