"""中文语料的一次性注音管线：用 pypinyin 给源文本预注音，生成 src/content 的 JSON。

为什么是「一次性」：
- 拼音不引运行时词典（AGENTS §3 / §11），应用打包后只读这里生成的 JSON；
- 重新注音是开发期行为，pypinyin 不是 package.json 依赖，不参与 pnpm build；
- 想重新生成时，在本机装一次 pypinyin，然后运行：
      python scripts/zh-annotate.py

输入（人工维护、可读性优先）：
    src/content/zh-sources/zh-chars.source.json   { "text": "常用字…" }
    src/content/zh-sources/zh-words.source.json   ["常用词", …]
    src/content/zh-sources/zh-texts.source.json   [{ id, title, author, source, text }, …]

输出（应用实际 import 的数据，带 pre-annotated pinyin）：
    src/content/zh-chars.json
    src/content/zh-words.json
    src/content/zh-texts.json

人工校对规则（apply_rules）：
- 一 / 不 统一按本调标注；
- 补语「得」、状语「地」、动态助词「着」按语境轻声；
- 常见轻声词（时候、东西、事情、朋友、喜欢、认识、衣服、眼睛、耳朵、嘴巴、
  故事、地方、窗户、叠词）单独校正；
- 单字表保留字典默认读音，多音字以语料为准（AGENTS §7.4）。
"""

import json
import re
import sys
from pathlib import Path

from pypinyin import pinyin, Style

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "src" / "content" / "zh-sources"
OUTPUT = ROOT / "src" / "content"

HAN_RE = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff]")


def load(name):
    with open(SOURCE / name, encoding="utf-8") as f:
        return json.load(f)


def han_chars(text):
    return [ch for ch in text if HAN_RE.match(ch)]


def raw_tokens(text):
    """与 text 中汉字顺序一一对应的带声调拼音。"""
    result = []
    for ch, item in zip(text, pinyin(text, style=Style.TONE, heteronym=False)):
        if HAN_RE.match(ch):
            result.append(item[0])
    return result


def apply_rules(chars, tokens):
    """人工校对：本调、轻声、补语「得」、状语「地」、助词「着」、多音字。"""
    tokens = list(tokens)
    for i, ch in enumerate(chars):
        if ch == "一":
            tokens[i] = "yī"
        elif ch == "不":
            tokens[i] = "bù"
        elif ch == "得":
            tokens[i] = "de"
        elif ch == "着":
            tokens[i] = "zhe"
        elif ch == "都":
            tokens[i] = "dōu"
        elif ch == "地":
            tokens[i] = "dì" if i > 0 and chars[i - 1] == "扫" else "de"

    neutral = {
        ("时", "候"): ["shí", "hou"],
        ("东", "西"): ["dōng", "xi"],
        ("事", "情"): ["shì", "qing"],
        ("朋", "友"): ["péng", "you"],
        ("喜", "欢"): ["xǐ", "huan"],
        ("认", "识"): ["rèn", "shi"],
        ("衣", "服"): ["yī", "fu"],
        ("眼", "睛"): ["yǎn", "jing"],
        ("耳", "朵"): ["ěr", "duo"],
        ("嘴", "巴"): ["zuǐ", "ba"],
        ("故", "事"): ["gù", "shi"],
        ("地", "方"): ["dì", "fang"],
        ("窗", "户"): ["chuāng", "hu"],
        ("妈", "妈"): ["mā", "ma"],
        ("爸", "爸"): ["bà", "ba"],
        ("哥", "哥"): ["gē", "ge"],
        ("姐", "姐"): ["jiě", "jie"],
        ("妹", "妹"): ["mèi", "mei"],
        ("星", "星"): ["xīng", "xing"],
        ("照", "片"): ["zhào", "piàn"],
    }
    for i in range(len(chars) - 1):
        pair = (chars[i], chars[i + 1])
        if pair in neutral:
            tokens[i], tokens[i + 1] = neutral[pair]
    return tokens


def main():
    chars_text = "".join(dict.fromkeys(han_chars(load("zh-chars.source.json")["text"])))
    # 单字练习不套上下文规则，保留字典默认读音（多音字以语料注音为准）
    chars_tokens = raw_tokens(chars_text)

    unique_words = []
    for word in load("zh-words.source.json"):
        word = word.strip()
        if word and all(HAN_RE.match(ch) for ch in word) and word not in unique_words:
            unique_words.append(word)

    words = []
    for word in unique_words:
        tokens = apply_rules(list(word), raw_tokens(word))
        words.append({"word": word, "pinyin": " ".join(tokens)})

    texts = []
    for item in load("zh-texts.source.json"):
        chars = han_chars(item["text"])
        tokens = apply_rules(chars, raw_tokens(item["text"]))
        assert len(tokens) == len(chars), (item["id"], len(tokens), len(chars))
        texts.append(
            {
                "id": item["id"],
                "title": item["title"],
                "author": item["author"],
                "source": item["source"],
                "text": item["text"],
                "pinyin": " ".join(tokens),
            }
        )

    outputs = {
        "zh-chars.json": {"text": chars_text, "pinyin": " ".join(chars_tokens)},
        "zh-words.json": words,
        "zh-texts.json": texts,
    }
    for name, payload in outputs.items():
        with open(OUTPUT / name, "w", encoding="utf-8", newline="\n") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
            f.write("\n")

    print("chars:", len(chars_text))
    print("words:", len(words))
    for item in texts:
        print("text:", item["id"], "han=", len(han_chars(item["text"])))


if __name__ == "__main__":
    sys.exit(main())
