"""다시 긁지 않고 사진만 새로 맞춘다(mokgagu-photos 에 사진을 더 받은 뒤): python -m collect.photos
- e뮤지엄: 받아 둔 사진 주소를 채움
- 모든 소스: 사진·이용조건 없는 기물은 뺌, 해외 소스는 mokgagu-photos 사본 주소로(common.photo_only)"""
import json, os
from collect.common import OUT, build_index, write_source
from collect.sources.emuseum import _local_photo


def main():
    for f in sorted(os.listdir(OUT)):
        if not f.endswith('.json') or f in ('index.json', 'all.json'):
            continue
        d = json.load(open(os.path.join(OUT, f), encoding='utf8'))
        items, meta = d.pop('items'), {k: v for k, v in d.items() if k not in ('source', 'updated', 'count')}
        if d['source'] == 'emuseum':
            for o in items:
                img, full = _local_photo(o['object_id'])
                if img:
                    o['image'], o['image_full'] = img, full
        write_source(d['source'], items, meta)
    build_index()


if __name__ == '__main__':
    main()
