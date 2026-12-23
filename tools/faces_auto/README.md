# 도록 사진에서 앞면 저절로 펴기 (faces/q)

「우리 집에 놓아 보기」 3D에서 도록 기물의 앞면·옆면을 붙이는 자료(`faces/q/도록.json`)를 만든다. 형식은 `room3d.js`의 설명을 볼 것.

순서: `cand.js`(담을 수 있는 기물 고르기, 결과에서 사진이 있고 세 치수가 다 있는 것만 `/tmp/ok2.json`으로 추림) → `all.py`(배경 가려내고 상자 자세 맞추기) → `fin.py`(다리·천판·비침) → `out.py`(눈으로 고른 목록을 적용해 저장).

- 필요한 것: opencv-python-headless, scipy, numpy. 사진은 mokgagu-photos 저장소에서 읽고 중간 결과는 `/tmp`에 둔다.
- `out.py`의 BAD·OK는 `fin.py`가 늘어놓은 차례 번호라 기물이 늘면 견본표를 다시 보고 골라야 한다. DROP·FIX는 사진 이름이라 그대로 쓴다.
- 한 점만 고칠 때는 FIX에 앞면·옆면 네 모서리 화소를 적는다.
