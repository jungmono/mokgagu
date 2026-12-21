"""수집 실행: python -m collect.run [소스 …] [--open-only] [--index-only]
소스: emuseum met vam aic cleveland khs seoulhm gogung (생략하면 전부)
결과: data/museums/<소스>.json, index.json, all.json
환경변수(키): EMUSEUM_API_KEY(선택), SEOUL_API_KEY(서울역사박물관)"""
import argparse, importlib, sys, traceback
from collect.common import write_source, build_index

ALL = ['emuseum', 'met', 'vam', 'aic', 'cleveland', 'khs', 'seoulhm', 'gogung']


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('sources', nargs='*', default=ALL)
    ap.add_argument('--open-only', action='store_true', help='CC0·공공누리처럼 이용조건이 확인된 것만(V&A 등 제외)')
    ap.add_argument('--index-only', action='store_true')
    a = ap.parse_args(argv)
    failed = []
    if not a.index_only:
        for src in a.sources:
            print(f'== {src}', flush=True)
            try:
                items, meta = importlib.import_module(f'collect.sources.{src}').collect()
            except Exception:  # noqa: BLE001 — 한 소스가 막혀도 나머지는 계속
                traceback.print_exc(); failed.append(src); continue
            if a.open_only:
                items = [x for x in items if x['license']['code'] and x['license']['code'] != 'VA-TERMS']
            write_source(src, items, meta)
    build_index()
    if failed:
        print('실패한 소스:', ', '.join(failed))
    return 0


if __name__ == '__main__':
    sys.exit(main())
