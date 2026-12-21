"""다시 긁지 않고 e뮤지엄 사진 주소만 새로 채운다(mokgagu-photos 에 사진을 더 받은 뒤): python -m collect.emu_photos"""
import json, os
from collect.common import OUT, build_index
from collect.sources.emuseum import _local_photo


def main():
    p = os.path.join(OUT, 'emuseum.json')
    d = json.load(open(p, encoding='utf8')); n = 0
    for o in d['items']:
        if not (o.get('license') or {}).get('code'):
            continue  # 공공누리 표시 없는 것은 사진을 싣지 않음
        img, full = _local_photo(o['object_id'])
        if img and o.get('image') != img:
            o['image'], o['image_full'] = img, full; n += 1
    json.dump(d, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(f'사진 주소 {n}점 새로 채움, 사진 있음 {sum(1 for o in d["items"] if o.get("image"))}/{len(d["items"])}')
    build_index()


if __name__ == '__main__':
    main()
