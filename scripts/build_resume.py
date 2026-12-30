"""Build the optional one-page download using the actual CV from index.html.

From the site root, install reportlab and lxml, then run python scripts/build_resume.py.
On systems without Microsoft YaHei, pass two static Chinese TrueType fonts in
CV_REGULAR and CV_BOLD. The website itself has no build or runtime dependency.
"""
from hashlib import sha256
from os import environ
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import re

from lxml import html
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://2wangyu.github.io/"
W, H = A4
LEFT, RIGHT = 40, W - 40
INK, MUTED, GREEN, RULE = "#182e2b", "#425d55", "#006451", "#c2d5cd"
BODY, BOLD = "Body", "Bold"
SIZE = 10.6


def source():
    markup = (ROOT / "index.html").read_text(encoding="utf-8")
    doc = html.fromstring(markup)
    cv = doc.find_class("resume-sheet")[0]
    photo = ROOT / cv.find(".//img").get("src")
    raw = markup.split('<div class="resume-sheet">', 1)[1].split('<section id="blog"', 1)[0].strip()
    fingerprint = sha256(raw.encode("utf-8") + photo.read_bytes()).hexdigest()
    return doc, cv, photo, fingerprint


def content(node):
    return re.sub(r"\s+", " ", node.text_content()).strip().replace("–", "-")


def measure(text, face=BODY, size=SIZE):
    return pdfmetrics.stringWidth(text, face, size)


def wrap(text, width):
    # Keep model names and numbers intact. Never start a line with punctuation.
    tokens = re.findall(r"[A-Za-z0-9./%-]+|.", text)
    line = ""
    for i, token in enumerate(tokens):
        tail = tokens[i+1] if i+1 < len(tokens) and tokens[i+1] in "，。）、；" else ""
        if line and measure(line + token + tail) > width:
            yield line.rstrip()
            line = ""
        line = (line + token).lstrip()
    if line:
        yield line


def draw(doc, cv, photo, fingerprint, output):
    c = Canvas(str(output), pagesize=A4, invariant=True, pageCompression=1, initialFontName=BODY)
    intro = cv.find("header")
    name = content(intro.find(".//h3"))
    c.setAuthor(name)
    c.setTitle(name + " | " + content(intro.find(".//p")).split("：")[-1].split()[0])
    c.setSubject("CV " + fingerprint)
    c.setCreator("2wangyu.github.io")

    def text(x, y, value, face=BODY, size=SIZE, color=INK, limit=RIGHT):
        end = x + measure(value, face, size)
        if end > limit + .1:
            raise ValueError(f"Line too wide: {value}")
        c.setFont(face, size)
        c.setFillColor(HexColor(color))
        c.drawString(x, H-y, value)
        return end

    def line(y, x=LEFT, end=RIGHT):
        c.setStrokeColor(HexColor(RULE))
        c.setLineWidth(.55)
        c.line(x, H-y, end, H-y)

    def link(ref, x, y, end, bottom):
        c.linkURL(urljoin(SITE, ref), (x, H-bottom, end, H-y), relative=0, thickness=0)

    def section(node, y):
        x = text(LEFT, y, content(node.find("h3")), BOLD, 13, GREEN)
        line(y-4, x+14)
        return y + 22

    def heading(node, y):
        title, period = node.find(".//h4"), content(node.find_class("period")[0])
        x = RIGHT - measure(period, BODY, 9.4)
        text(x, y, period, BODY, 9.4, MUTED)
        end = text(LEFT, y, title.text, BOLD, 11.3, limit=x-10)
        if title.find("span") is not None:
            text(end+12, y, content(title.find("span")), BODY, 10, MUTED, limit=x-10)
        if node.get("id"):
            text(end+5, y, "↗", BODY, 9.5, GREEN, limit=x-2)
            link("#"+node.get("id"), LEFT, y-13, end+17, y+4)
        return y+19

    def paragraph(node, x, y, leading):
        # Match the HTML emphasis, including the two different scoring rules.
        bold = {content(b) for b in node.iter("strong")}
        pattern = "(" + "|".join(map(re.escape, sorted(bold, key=len, reverse=True))) + ")"
        for row in wrap(content(node), RIGHT-x):
            runs = re.split(pattern, row) if bold else [row]
            line_text = c.beginText(x, H-y)
            line_text.setFillColor(HexColor(INK))
            for run in filter(None, runs):
                line_text.setFont(BOLD if run in bold else BODY, SIZE)
                line_text.textOut(run)
            if line_text.getX() > RIGHT + .1:
                raise ValueError(f"Line too wide: {row}")
            c.drawText(line_text)
            y += leading
        return y

    def bullets(node, y):
        for li in node.iter("li"):
            c.setFillColor(HexColor(GREEN))
            c.circle(LEFT+3, H-y+3.6, 1.5, stroke=0, fill=1)
            y = paragraph(li, LEFT+12, y, 16.5)
        return y

    # Contact details are read from the two visible links, including their URI schemes.
    text(LEFT, 58, name, BOLD, 24)
    text(LEFT+62, 57, content(doc.find(".//h1/em")), BODY, 14, GREEN)
    intent = intro.find_class("resume-profile__intent")[0]
    pos = text(LEFT, 81, intent.text.strip(), BOLD, 11.5)
    text(pos+12, 81, content(intent.find("span")), BODY, 10.5, GREEN)
    text(LEFT, 99, content(intro.find_class("resume-profile__facts")[0]), BODY, 10, MUTED)
    c.drawImage(str(photo), RIGHT-59, H-104, width=59, height=69, preserveAspectRatio=True)
    for i, anchor in enumerate(intro.iter("a")):
        label = anchor.find("span")
        y = 67 + i*19
        text(296, y, content(label), BODY, 9, MUTED)
        end = text(324, y, label.tail.strip(), BODY, 10.3, INK, limit=RIGHT-65)
        link(anchor.get("href"), 296, y-11, end, y+3)

    education, cases, research = [
        cv.get_element_by_id(key).getparent()
        for key in ("resume-education", "resume-summary", "resume-projects")
    ]
    y = section(education, 128)
    y = heading(education, y)
    c.setFillColor(HexColor("#eff6f1"))
    c.roundRect(LEFT, H-y-14, RIGHT-LEFT, 27, 4, fill=1, stroke=0)
    for item, x in zip(education.iter("dt"), (LEFT+10, 197, 323, 444), strict=True):
        end = text(x, y+4, content(item), BODY, 9.2, MUTED)
        text(end+6, y+4, content(item.getnext()), BOLD, 10.5)
    text(LEFT, y+32, content(education.find(".//p")))
    text(LEFT, y+52, content(education.find(".//h5")), BOLD, 10.8)
    y = bullets(education, y+70)

    # A two-line project label and a short, linked account of the work.
    y = section(cases, y+10)
    details = LEFT + 128
    for anchor in cases.iter("a"):
        title = content(anchor.find(".//h4"))
        context = content(anchor.find_class("case-context")[0])
        end = text(LEFT, y, title, BOLD, 10.5, GREEN, limit=details-17)
        text(end+3, y, "↗", BODY, 9, GREEN, limit=details-5)
        text(LEFT, y+16, context, BODY, 9, MUTED, limit=details-5)
        description = anchor.find("p")
        start = y
        for sentence in description.findall("span") or [description]:
            y = paragraph(sentence, details, y, 15.5)
        y = max(y, start+31)  # reserve space for both title and context
        link(anchor.get("href"), LEFT, start-12, RIGHT, y-12)
        y += 6.5

    y = section(research, y+3)
    for entry in research.iter("article"):
        y = bullets(entry, heading(entry, y)) + 7

    if y > H-57:
        raise ValueError(f"Review résumé length before exporting ({y:.1f} pt).")
    line(H-56)
    site = cv.find_class("print-site")[0]
    text(LEFT, H-37, site.text.strip(), BODY, 9.5, MUTED)
    ref = site.find("a")
    text(LEFT+106, H-37, content(ref), BOLD, 9.5, GREEN)
    link(ref.get("href"), LEFT, H-49, LEFT+260, H-32)
    text(RIGHT-102, H-37, "点击项目名查看详情 ↗", BODY, 9.3, MUTED)
    c.showPage()
    c.save()


if __name__ == "__main__":
    doc, cv, photo, fingerprint = source()
    required = {ord(ch) for ch in content(cv) + "↗点击项目名查看详情 " if not ch.isspace()}
    for name, variable, default in [(BODY, "CV_REGULAR", "msyh.ttc"), (BOLD, "CV_BOLD", "msyhbd.ttc")]:
        font = TTFont(name, environ.get(variable, "C:/Windows/Fonts/" + default))
        missing = required.difference(font.face.charWidths)
        if missing:
            raise ValueError("Unsupported characters: " + "".join(map(chr, missing)))
        pdfmetrics.registerFont(font)
    output = ROOT / urlsplit(doc.find_class("download")[0].get("href")).path
    output.parent.mkdir(exist_ok=True)
    draw(doc, cv, photo, fingerprint, output)
    print(output.name, output.stat().st_size, "bytes")
