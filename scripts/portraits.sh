#!/bin/sh
# Head and shoulders of each Gemini student, for the choice cards. Needs: brew install webp
cd "$(dirname "$0")/.." || exit 1
for id in student student-2 student-3 student-4; do
  for file in docs/design/models/$id.jpg docs/design/models/$id.png; do
    [ -f "$file" ] || continue
    w=$(sips -g pixelWidth "$file" | awk '/pixelWidth/{print $2}')
    h=$(sips -g pixelHeight "$file" | awk '/pixelHeight/{print $2}')
    cwebp -quiet -q 84 -crop $((w * 29 / 100)) $((h * 3 / 100)) $((w * 42 / 100)) $((w * 42 / 100)) -resize 280 280 "$file" -o src/assets/portrait-$id.webp
  done
done
