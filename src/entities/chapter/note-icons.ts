const svgNamespace = 'http://www.w3.org/2000/svg'
const headingPaths = {
  chapter: 'M12 7v14M3 4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3z',
  section: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  topic: 'm9 18 6-6-6-6',
}

export function chapterHeadingText(text: string) {
  return text.replace(/[#*0-9]\uFE0F?\u20E3|\p{Regional_Indicator}|\p{Extended_Pictographic}[\uFE0E\uFE0F\p{Emoji_Modifier}]*(?:\u200D\p{Extended_Pictographic}[\uFE0E\uFE0F\p{Emoji_Modifier}]*)*/gu, '')
}

export function withChapterHeadingIcons(html: string) {
  const document = new DOMParser().parseFromString(html, 'text/html')
  const style = document.createElement('style')
  style.textContent = '.rp-note-icon { display:inline-block; width:1em; height:1em; margin-inline-end:.45em; vertical-align:-.13em; color:inherit; }'
  document.head.append(style)
  for (const heading of document.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const text = walker.currentNode
      text.nodeValue = chapterHeadingText(text.nodeValue ?? '')
    }
    const icon = document.createElementNS(svgNamespace, 'svg')
    icon.setAttribute('class', 'rp-note-icon')
    icon.setAttribute('viewBox', '0 0 24 24')
    icon.setAttribute('fill', 'none')
    icon.setAttribute('stroke', 'currentColor')
    icon.setAttribute('stroke-width', '2')
    icon.setAttribute('stroke-linecap', 'round')
    icon.setAttribute('stroke-linejoin', 'round')
    icon.setAttribute('aria-hidden', 'true')
    icon.setAttribute('focusable', 'false')
    const path = document.createElementNS(svgNamespace, 'path')
    path.setAttribute('d', headingPaths[heading.tagName === 'H1' ? 'chapter' : heading.tagName === 'H2' ? 'section' : 'topic'])
    icon.append(path)
    heading.prepend(icon)
  }
  return '<!doctype html>' + document.documentElement.outerHTML
}
