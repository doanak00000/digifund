# Kế hoạch Showroom 3D v2 — Digifund Tech Center

> **Cách dùng file này:** mở session mới và nói: *"Đọc `SHOWROOM-V2-PLAN.md` và làm theo kế hoạch, bắt đầu từ Giai đoạn 1."*
> File này tự đủ ngữ cảnh — session mới không cần lịch sử chat cũ.
> Ngôn ngữ trả lời người dùng: **tiếng Việt**. Không thêm dòng Claude/Co-Authored-By vào commit.

---

## 0. Yêu cầu của người dùng (nguyên văn ý)

1. Phong cách **phòng sạch công nghệ cao**, chi tiết và chỉn chu hơn bản hiện tại.
2. **Bỏ màn "Bắt đầu tham quan"** — vào trang là được dẫn đi tham quan luôn.
3. **Sản phẩm không dùng ảnh, mà là mô hình 3D** trông thật. **Hover** lên mô hình → hiện **thông tin sơ bộ** + **link tới trang chi tiết sản phẩm**.

Giữ nguyên các quyết định đã chốt trước đó: trang riêng `showroom.html`; nút "Tham quan mô phỏng 3D" trên trang chủ VI/EN; sản phẩm tiêu biểu do Claude tự chọn; web tĩnh HTML/CSS/JS thuần (không build step), deploy GitHub Pages.

---

## 1. Hiện trạng (bản v1) — đọc trước khi làm

**Trạng thái git:** bản v1 **chưa commit** (người dùng đang xem local). Các file:

| File | Vai trò |
|---|---|
| `showroom.html` | Trang, importmap `three@0.169.0` từ jsDelivr, lớp UI (top bar, intro, panel, nav, `<dialog>` sản phẩm, fallback) |
| `assets/js/showroom.js` (~62 KB) | Toàn bộ: dữ liệu `BAYS`, `STOP_INFO`, i18n `UI`, dựng cảnh, tour camera, picking, UI |
| `assets/css/showroom.css` | UI phủ trên canvas (dùng token màu/ font giống `home-v2.css`) |
| `assets/images/showroom/*.jpg` | 30 ảnh 512px làm thẻ sản phẩm (v2 **không** dùng trong cảnh 3D nữa; vẫn dùng cho fallback + ảnh trong tooltip nếu muốn) |
| `index.html`, `index-en.html` | Đã thêm nút `.chain__tour` → `showroom.html?lang=vi|en`; bump `home-v2.css?v=20261107a` |
| `assets/css/home-v2.css` | Thêm `.chain__head .chain__tour { margin-top: 22px; }` |
| `sitemap.xml` | Đã thêm `showroom.html` |

**Kiến trúc v1 (giữ ý tưởng, viết lại cho gọn):**
- Hội trường dài theo trục −Z: sảnh (z 6.5→14) → buồng thổi khí (z 3.5→6.5, cửa kính trượt mở theo khoảng cách camera) → 5 khu (z0 = −3 − 8·i, khu chẵn bên trái x<0, lẻ bên phải) → tường cuối z = −40. Rộng x ±7, cao 3.6 m.
- 8 điểm dừng: 0 sảnh, 1 air shower, 2–6 khu 01–05, 7 tường cuối. `?stop=k` mở thẳng điểm dừng k (giữ tính năng này).
- Bay sản phẩm: kệ inox + 6 thẻ ảnh (PlaneGeometry + CanvasTexture) + tủ kính có "hero model" procedural + biển treo.
- Camera: bay theo `CatmullRomCurve3`, `setViewOffset` để chừa chỗ cho panel (trái trên desktop, dưới trên mobile), kéo để nhìn quanh (yaw ±0.75, pitch ±0.3).
- i18n: `?lang=vi|en` > `localStorage['digifund-lang']`; nút ngôn ngữ hiển thị **ngôn ngữ đang xem** (VI/EN) — giữ quy ước này.
- Fallback khi không có WebGL: gallery HTML theo khu.
- Ánh sáng: `RoomEnvironment` + PMREM, ACES tone mapping, Hemisphere + Directional, PointLight màu theo khu, khu 02 đèn vàng (amber 0xffb02a).

**Liên kết trang chi tiết sản phẩm (quan trọng cho hover-link):**
- Trang nhóm hỗ trợ deep-link mở modal sản phẩm: `./<trang-nhóm>.html?sku=<SKU>` (xem `assets/js/product-detail-engine.js`: `skuPath`, `keyBySku`).
- Trang nhóm VI/EN:
  - Nhóm 1 Wafer: `san-pham-silicon-wafer-substrate.html` / `silicon-wafer-substrate-products.html`
  - Nhóm 2 Vật liệu chế tạo: `san-pham-hoa-chat-vat-tu.html` / `chemicals-and-supplies.html`
  - Nhóm 3 Đóng gói: `san-pham-vat-lieu-dong-goi.html` / `advanced-packaging-materials.html`
  - Nhóm 4 Thiết bị phòng sạch: `san-pham-thiet-bi-phong-sach.html` / `cleanroom-lab-equipment.html`
  - Nhóm 5 Năng lượng tái tạo: `san-pham-nang-luong-tai-tao.html` / `renewable-energy-materials.html`
- Dữ liệu sản phẩm: `assets/js/products-data.js` (cũ, có SKU/thông số) + `assets/js/products-data-v2.js` (xếp lại 5 nhóm, `window.PD_DATA_V2`). Nhiều mục mới ("fresh") **không có SKU** → link về trang nhóm (không `?sku=`).
- **Việc phải làm:** với mỗi sản phẩm trong showroom, tra SKU thật trong 2 file data (grep `sku:`). Có SKU → link `?sku=`; không có → link trang nhóm. **Không bịa SKU.**

**Công cụ test đã dùng ở v1 (tạo lại ở `tools/showroom-test/`):**
- Server: `python -m http.server 8080 --bind 127.0.0.1` (chạy nền).
- Chrome headless có WebGL: `chrome.exe --headless=new --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --remote-debugging-port=9333 --user-data-dir=<scratchpad>/chr`.
- Script CDP (Node 24 có `WebSocket` sẵn) — xem **Phụ lục A**. Dùng để: emulate mobile 390×844, chụp từng `?stop=k`, giả lập hover/click, gom lỗi console.
- Headless thường không thu nhỏ dưới ~500px → **phải** dùng `Emulation.setDeviceMetricsOverride` cho mobile.
- Khi dọn dẹp chỉ kill process Chrome có `--user-data-dir` trong scratchpad, **không** đụng Chrome của người dùng.

---

## 2. Mục tiêu v2 & tiêu chí hoàn thành

| # | Mục tiêu | Tiêu chí chấp nhận |
|---|---|---|
| G1 | Phòng sạch chi tiết, "thật" hơn | Có đủ các hạng mục kiến trúc/đạo cụ ở §3; ảnh chụp từng điểm dừng không còn mảng tường/sàn trống đơn điệu; vật liệu PBR có phản xạ (inox, kính, epoxy) |
| G2 | Vào là tham quan | Không còn nút "Bắt đầu"; sau khi tải xong camera tự đi sảnh → air shower → khu 01…; có nút Tạm dừng/Tiếp tục; người dùng tương tác thì tự tạm dừng |
| G3 | Sản phẩm là mô hình 3D | 30 sản phẩm = 30 mô hình procedural (không plane ảnh); nhận ra được loại sản phẩm khi nhìn |
| G4 | Hover → info + link | Hover (desktop) / chạm (mobile) mô hình → tooltip neo theo mô hình: tên, 2–3 thông số, nút "Xem chi tiết" (đúng `?sku=` nếu có) + "Nhận báo giá"; mô hình được highlight |
| G5 | Hiệu năng | Desktop tầm trung ≥ 50 fps; mobile tầm trung ≥ 30 fps; tải ban đầu ≤ 2.5 MB (không tính three.js từ CDN); draw calls ≤ 250 desktop / ≤ 150 mobile |
| G6 | Không vỡ cái đang có | Fallback no-WebGL, i18n VI/EN, `?stop=`, nút trang chủ, reduced-motion vẫn chạy |

**Ngoài phạm vi:** đi tự do WASD, âm thanh, nhân vật người, file GLB từ nguồn ngoài (xem §6.4 nếu muốn thêm sau), analytics.

---

## 3. Phong cách phòng sạch — đặc tả chi tiết

### 3.1 Bảng màu & vật liệu (PBR, `MeshStandardMaterial`/`MeshPhysicalMaterial`)

| Vật liệu | Màu | roughness / metalness | Ghi chú |
|---|---|---|---|
| Panel tường sandwich | #EEF2F7 | 0.55 / 0 | Khe nối dọc 1.2 m, chân tường bo cong (coving) R=0.1 m |
| Sàn nâng / epoxy | #E3E8EE | 0.25 / 0.05 | Ô 0.6 m, ~1/3 ô đục lỗ; phản chiếu nhẹ môi trường |
| Inox 304 chải xước | #C9D1DA | 0.32 / 1.0 | Bàn, kệ, wet bench; normal map xước ngang (canvas) |
| Nhôm khung | #B8C1CC | 0.4 / 0.9 | Khung vách kính, ray trần |
| Kính | — | `MeshPhysicalMaterial` transmission 0.9, ior 1.5, thickness 0.01 (desktop); mobile dùng opacity 0.18 | Vách, cửa, tủ kính |
| Polypropylene trắng (wet bench) | #F4F6F8 | 0.6 / 0 | |
| Nhựa tối (máy) | #1F2A3A | 0.5 / 0.2 | Mặt máy, màn hình |
| Đèn | trắng 5000K `#F5F8FF` emissive | — | Khu quang khắc: vàng 590 nm `#FFC247` |
| Nhấn thương hiệu | #2563EB / #3B82F6 | emissive nhỏ | Viền LED, biển |

Màu nhận diện 5 khu (giữ từ v1): 01 #3B82F6, 02 #F59E0B (vàng – phòng quang khắc), 03 #8B5CF6, 04 #06B6D4, 05 #10B981.

### 3.2 Kiến trúc
- **Trần FFU**: lưới nhôm, tấm FFU 1.2×0.6 có mặt lưới đục lỗ (normal map), xen **đèn giọt nước (teardrop)** dạng thanh dài phát sáng; dùng `InstancedMesh` cho đèn và khung.
- **Sàn nâng**: ô 0.6 m đục lỗ (return air), vạch dẫn đường xanh, vạch vàng–đen quanh khu thiết bị, logo Digifund in sàn ở sảnh.
- **Tường**: panel sandwich, cửa sổ quan sát kính dài (viewing window) nhìn ra hành lang tối có đèn xanh mờ (gợi cảm giác fab phía sau), lưới hồi gió sát chân tường.
- **Cột/chase wall**: hộp kỹ thuật giữa các khu chứa ống khí (ống inox nằm ngang, van, nhãn N₂/CDA/PCW), máng cáp trên trần.
- **Vách kính** giữa các khu (khung nhôm), khu 02 vách phim lọc vàng.
- **Biển**: biển treo khu (giữ), biển cấp sạch "ISO 5 / ISO 7" ở cửa, biển an toàn nhỏ (kính bảo hộ, găng tay).

### 3.3 Lối vào (thay cho sảnh trống)
1. **Sảnh / quầy lễ tân**: quầy trắng bo cong có logo phát sáng, màn hình chào "Welcome to Digifund Tech Center".
2. **Phòng thay đồ (gowning)**: ghế băng qua (crossover bench), tủ treo bunny suit (3–4 bộ treo — lưới hình người đơn giản bằng capsule trắng), hộp găng/khẩu trang, **thảm dính (sticky mat)** màu xanh nhạt trước cửa.
3. **Air shower**: buồng inox, vòi phun 2 bên (giữ texture), **đèn trạng thái** đỏ/xanh trên cửa (interlock: cửa trong chỉ mở khi đèn xanh), hiệu ứng tia khí 3 giây (giữ).
4. **Đồng hồ chênh áp** (magnehelic) trên tường + **màn hình đếm hạt** (particle counter: "0.5 µm: 2 / ft³ · ISO 5 ✓").

### 3.4 Trong phòng sạch — đạo cụ khí quyển (không click được)
- Tháp đèn trạng thái máy (đỏ/vàng/xanh, nhấp nháy chậm) trên mỗi thiết bị.
- Xe đẩy wafer inox có hộp FOUP/cassette; tủ khô N₂ (dry cabinet) cửa kính có wafer box bên trong.
- Pass-through box trên vách.
- Màn hình giám sát môi trường ở mỗi khu (nhiệt độ/độ ẩm/ISO, đồ thị chạy).
- Nút dừng khẩn cấp (EMO) đỏ, bình chữa cháy CO₂ ở góc.
- Hạt dòng khí laminar (giữ, giảm mật độ, rơi thẳng chậm).

### 3.5 Ánh sáng & hậu kỳ
- Giữ `RoomEnvironment` (PMREM) cho phản xạ; tăng `environmentIntensity` cho inox.
- **Bóng giả (baked contact shadow)**: decal tròn/blob tối mềm dưới mỗi vật (texture radial gradient) — rẻ hơn shadow map.
- Desktop (tier high): `EffectComposer` + `UnrealBloomPass` rất nhẹ (threshold cao, chỉ đèn/LED nở sáng) + `SMAAPass` hoặc `OutputPass`. Mobile: tắt hậu kỳ.
- Khu 02: ánh sáng vàng toàn khu (đổi màu đèn trần + PointLight amber), mọi bề mặt trắng ngả vàng.

---

## 4. Luồng trải nghiệm mới (bỏ màn "Bắt đầu")

1. **Tải trang:** canvas hiện ngay; overlay mỏng chỉ có logo + thanh tiến trình (không nút). Vì mô hình procedural, chỉ chờ font (canvas text) + vài texture → thường < 1.5 s.
2. **Tự động vào:** tải xong → overlay mờ dần → camera tự bay: sảnh (dừng 3 s) → gowning (2 s) → air shower (hiệu ứng khí 3 s, đèn đổi đỏ→xanh, cửa trong mở) → khu 01.
3. **Tự tham quan (autoplay):** mỗi khu dừng **~8 s** rồi tự sang khu kế; thanh tiến trình nhỏ trên nút "Tiếp" cho biết còn bao lâu.
4. **Nút điều khiển:** ⏸/▶ (tạm dừng/tiếp tục), ←/→, các chấm. Bất kỳ tương tác nào (hover sản phẩm, kéo nhìn, click, phím) → **tự tạm dừng autoplay**; hiện gợi ý "▶ Tiếp tục tham quan".
5. **Tường cuối:** dừng hẳn, panel CTA "Nhận báo giá / Xem catalog / Xem lại từ đầu".
6. **Reduced motion:** không bay; chuyển cảnh bằng fade, không autoplay (vẫn vào thẳng, không màn bắt đầu).
7. **`?stop=k`:** vào thẳng điểm dừng k, autoplay **tạm dừng** sẵn.
8. Gợi ý thao tác hiện 1 lần dạng toast nhỏ (4 s): desktop "Rê chuột lên sản phẩm để xem thông tin · kéo để nhìn quanh"; mobile "Chạm vào sản phẩm · vuốt để nhìn quanh".

---

## 5. Sản phẩm dạng mô hình 3D

### 5.1 Nguyên tắc dựng
- **Procedural Three.js** (Box/RoundedBox/Cylinder/Lathe/Extrude/Torus/Tube), không file model → nhẹ, không lo bản quyền.
- Dùng `LatheGeometry` cho chai/lọ (profile thật: thân, vai, cổ, nắp ren), `RoundedBoxGeometry` (`three/addons/geometries/RoundedBoxGeometry.js`) cho vỏ máy, `ExtrudeGeometry` có bevel cho khung/tấm.
- **Nhãn chai/hộp**: `CanvasTexture` vẽ nhãn thật (tên sản phẩm, logo Digifund, thể tích, mã) — bọc bằng cylinder mở (open-ended) hơi lớn hơn thân chai.
- Wafer: đĩa có **flat/notch**, mặt gương phản xạ (metalness 1, roughness 0.05) cho Si; vân die cầu vồng (iridescence của `MeshPhysicalMaterial`) cho wafer có pattern; SiC xanh rêu trong suốt nhẹ; sapphire trong suốt (transmission); GaN vàng nhạt.
- Mỗi mô hình là 1 `Group` + 1 **hitbox vô hình** (Box3 bao ngoài, `visible=false` nhưng raycast được) để hover ổn định.
- Mỗi factory trả `{ group, hitbox, anim?(dt,t) }`; tỷ lệ thật (mét), chi tiết vừa đủ (≤ 3k tam giác/món nhỏ, ≤ 15k/thiết bị lớn).
- Gộp hình học tĩnh trong cùng vật liệu bằng `BufferGeometryUtils.mergeGeometries` để giảm draw call.

### 5.2 Cách bày theo khu
- **Khu 01 Wafer:** quầy trưng bày inox dài có 6 **đế mica nghiêng** (wafer đứng trên giá đỡ), mỗi đế có **plaque** tên nhỏ; phía sau là tủ khô N₂ chứa hộp wafer.
- **Khu 02 Vật liệu (đèn vàng):** tủ hoá chất kính 2 tầng (chai), bàn inox (pad CMP, bia phún xạ, lọ vật liệu bốc bay).
- **Khu 03 Đóng gói:** bàn thao tác ESD (mặt xanh), cuộn băng, khung dicing, ống keo xi-lanh, khay chip.
- **Khu 04 Thiết bị:** **máy kích thước thật** đặt trên sàn (wet bench, tủ hút, mask aligner, spin coater trên bàn, kính hiển vi trên bàn, giá treo bunny suit).
- **Khu 05 Năng lượng & nano:** glovebox nhỏ + máy thử pin, trạm thử pin nhiên liệu, kệ lọ nano.
- Mỗi sản phẩm có **plaque** tên (CanvasTexture nhỏ, nghiêng 30°) và **vòng sáng sàn** mảnh màu khu.

### 5.3 Danh mục 30 mô hình (tên VI / EN — mô tả hình dựng — thông tin tooltip)

> "SKU?" = tra trong `products-data*.js`; có thì link `?sku=`, không có thì link trang nhóm.

**Khu 01 — Silicon Wafer & Substrate** (trang nhóm 1)
| Sản phẩm | Mô hình | Tooltip (2–3 dòng) |
|---|---|---|
| Silicon wafer | Đĩa Ø150 mm dày 0.7 mm, mặt gương, có flat; đứng trên giá mica + 2 wafer nằm trong cassette mở | CZ / FZ, P/N-type · 2″–12″ · SSP / DSP |
| Wafer SiC / SiC wafer | Đĩa Ø100 xanh rêu bán trong suốt, cạnh vát | 4H / 6H-SiC · N-type, HPSI · 2″–6″ |
| Sapphire | Đĩa trong suốt (transmission) có ánh xanh nhạt | Al₂O₃ cho epitaxy GaN, LED, quang học |
| GaN wafer | Đĩa nền Si xám + lớp phủ vàng nhạt ánh kim | GaN-on-Si / Sapphire / SiC, GaN tự đứng |
| Wafer SiN / SiN wafer | Đĩa Si với lớp phủ màu giao thoa (iridescence tím–xanh) | Phủ SiN LPCVD / PECVD · MEMS, quang tử |
| Wafer mang / Carrier wafer | Cặp đĩa: Si xám + thuỷ tinh trong, xếp chồng lệch | Si / borosilicate / quartz · bonding tạm thời |

**Khu 02 — Vật liệu chế tạo bán dẫn** (trang nhóm 2, ánh vàng)
| Sản phẩm | Mô hình | Tooltip |
|---|---|---|
| Photoresist | Chai thuỷ tinh nâu hổ phách 1 L (Lathe), nhãn trắng, nắp đen | Dương / âm, SU-8, PR dày · developer TMAH |
| HMDS | Chai thuỷ tinh nâu 500 mL, nhãn "HMDS Adhesion Promoter" | Cấp điện tử · prime pha hơi / phủ quay |
| CMP slurry | Can nhựa HDPE trắng sữa 5 L có quai + 2 chai 500 mL (giống ảnh cmp.jpg) | Oxide, Cu, W · hạt silica |
| Pad CMP / CMP pad | Đĩa pad Ø ~600 mm (thu nhỏ trưng bày) màu vàng kem có rãnh đồng tâm (normal map) + đĩa conditioner kim cương | PU cứng / poromeric mềm · rãnh XY, K-groove |
| Bia phún xạ / Sputtering target | Đĩa kim loại Ø2″–3″ dày, mặt gia công tiện (vân tròn), bonded trên backing plate đồng | Kim loại, oxide, hợp kim · 99,95–99,999% |
| Vật liệu bốc bay / Evaporation materials | Dãy lọ thuỷ tinh nhỏ chứa viên kim loại (instanced spheres màu Au/Ag/Cu/Ti) + cuộn dây | Viên, dây 99,99–99,999% · nhiệt & e-beam |

**Khu 03 — Vật liệu đóng gói tiên tiến** (trang nhóm 3)
| Sản phẩm | Mô hình | Tooltip |
|---|---|---|
| Băng dicing / Dicing tape | Cuộn băng xanh nhạt trong suốt trên lõi giấy | UV / back grinding · cắt & mài wafer |
| Lưỡi cắt / Dicing blade | Khung dicing inox + băng + wafer đã cắt lưới, cạnh là lưỡi hub mỏng | Lưỡi kim cương · cắt die |
| Underfill | Ống xi-lanh 30 cc trong suốt chứa keo đen + đầu kim | Gia cố mối hàn flip-chip |
| Epoxy bạc / Silver epoxy | Xi-lanh keo màu bạc + lọ nhỏ | Dẫn điện · gắn die |
| Màng gắn die / Die attach film | Cuộn màng mỏng trên lõi + tấm cắt sẵn | DAF mỏng, đều, không chảy keo |
| Hợp chất đúc / Mold compound | Viên EMC hình trụ đen xếp trong khay + 2 chip QFN đã đúc | EMC · độn silica ~70–90 wt% |

**Khu 04 — Thiết bị phòng sạch & công nghệ cao** (trang nhóm 4, máy kích thước thật)
| Sản phẩm | Mô hình | Tooltip |
|---|---|---|
| Spin coater | Hộp máy trắng bo góc, bát phủ inox, nắp kính bản lề, mâm quay (chạy anim), màn cảm ứng | 100–10 000 rpm · mẫu đến 8″ · chân không |
| Mask aligner | Thân máy lớn xám trắng, đèn UV phía trên, kính hiển vi canh mask 2 ống, bàn mẫu, màn hình | Đến 6″ · UV 365–436 nm · ~1–2 µm |
| Wet bench | Bàn PP trắng dài 1.8 m, 2 bể lõm, vòi DI, tấm chắn kính phía trước, hút khí phía sau, bảng điều khiển | PP / PVDF / inox 316 · wafer 2″–12″ |
| Tủ hút / Fume hood | Tủ cao 2.2 m, cửa kính kéo (sash) nửa mở, đèn trong tủ, đồng hồ lưu lượng | 1,2 / 1,5 / 1,8 m · 0,4–0,6 m/s · EN 14175 |
| Đồ phòng sạch / Cleanroom garments | Giá treo inox với 3 bộ bunny suit (capsule + cylinder trắng có mũ trùm), hộp găng | Bunny suit, găng, khẩu trang · ISO 4–7 |
| Kính hiển vi / Microscope | Kính hiển vi đứng: đế, thân chữ C, đầu 3 ống, mâm vật kính xoay, bàn XY | 50×–1000× · BF / DF / DIC · bàn 4″–8″ |

**Khu 05 — Năng lượng tái tạo & vật liệu nano** (trang nhóm 5)
| Sản phẩm | Mô hình | Tooltip |
|---|---|---|
| Nghiên cứu pin / Battery research | Máy thử pin đa kênh (hộp rack có hàng kẹp) + coin cell, pouch cell trên khay | Điện cực, lắp cell glovebox, thử nghiệm |
| Pin nhiên liệu / Fuel cell | Stack pin nhiên liệu (các tấm xếp lớp, bu lông xiết 4 góc, ống khí vào/ra) | Trạm thử PEMFC / DMFC · 50 W – 10 kW |
| Graphene oxide | Lọ thuỷ tinh 100 mL chứa dung dịch nâu sẫm (inner cylinder transmission màu) | Phân tán 4 mg/mL |
| Ống nano carbon / CNT | Lọ bột đen + mô hình phân tử ống nano (lưới lục giác cuộn, wireframe xoay chậm) | Đa lớp > 95% · Ø 10–20 nm |
| Nano vàng / Gold NP | Lọ dung dịch đỏ ruby (đặc trưng keo vàng 20 nm) | Nano vàng 20 nm dạng phân tán |
| TiO₂ nano | Lọ bột trắng + chén sứ | P25 anatase/rutile ≥ 99,5% · anatase 20 nm |

Thông số tooltip lấy đúng như bản v1 (đã đối chiếu với catalog & PDF profile). Nếu `products-data*.js` có thông số chính xác hơn cho SKU đó thì ưu tiên dữ liệu file.

### 5.4 Hover / chạm
- **Desktop:** raycast mỗi `pointermove` (throttle bằng requestAnimationFrame) vào mảng hitbox trong bán kính ≤ 10 m.
  - Hover vào: mô hình nâng nhẹ 2 cm + xoay chậm (nếu là vật nhỏ), **viền phát sáng** (khuyến nghị: `OutlinePass` ở tier high; tier thấp: tăng `emissive` màu khu 0.15), con trỏ `pointer`.
  - **Tooltip HTML** neo vào điểm trên đỉnh mô hình (project 3D→2D mỗi frame, kẹp trong màn hình, tránh panel): tên, dòng thông số, nút **"Xem chi tiết →"** (link `?sku=` / trang nhóm) và **"Nhận báo giá"**. Tooltip có `pointer-events` để bấm được; ẩn sau 300 ms khi rời cả mô hình lẫn tooltip.
  - Click mô hình = mở link chi tiết (cùng tab). Hover → tự **tạm dừng autoplay**.
- **Mobile/touch:** chạm 1 lần = chọn mô hình + hiện tooltip (dạng bottom-sheet thay panel khu); chạm "Xem chi tiết" để đi; chạm chỗ trống = đóng.
- **Bàn phím / a11y:** panel khu có danh sách 6 sản phẩm dạng nút; focus nút → highlight mô hình + mở tooltip; Enter = mở link. Tooltip có `role="dialog"`/`aria-live="polite"`.
- Bỏ `<dialog>` modal ảnh của v1 (thay bằng tooltip). Có thể giữ ảnh thật nhỏ trong tooltip (từ `assets/images/showroom/`) — **tuỳ chọn**, mặc định không.

---

## 6. Kỹ thuật

### 6.1 Cấu trúc file (ES modules, không build)
```
showroom.html
assets/css/showroom.css
assets/js/showroom/
  main.js          // khởi tạo, vòng lặp, chọn tier chất lượng, fallback
  data.js          // BAYS, sản phẩm (tên/thông số/sku/link), STOPS, chuỗi UI VI/EN
  materials.js     // vật liệu dùng chung + texture canvas (sàn, trần, inox xước, nhãn)
  room.js          // vỏ phòng, trần FFU, sàn, vách, cửa, air shower, gowning, đạo cụ khí quyển
  products/
    index.js       // registry: type -> factory
    wafers.js  chemicals.js  packaging.js  equipment.js  energy.js
  displays.js      // quầy, tủ, bàn trưng bày, plaque
  tour.js          // điểm dừng, bay camera, autoplay, look-around
  interact.js      // raycast, hover/tap, highlight, tooltip positioning
  ui.js            // panel, nav, tooltip DOM, i18n, toast
  post.js          // EffectComposer (tier high)
```
- Giữ importmap `three@0.169.0` (khớp trang chủ, tận dụng cache). Addons cần: `environments/RoomEnvironment.js`, `geometries/RoundedBoxGeometry.js`, `utils/BufferGeometryUtils.js`, `postprocessing/*` (EffectComposer, RenderPass, UnrealBloomPass, OutlinePass, OutputPass, SMAAPass).
- Version query `?v=YYYYMMDDx` cho mọi file JS/CSS (module con import với cùng `?v`) để tránh cache khi deploy.

### 6.2 Tier chất lượng
| Tier | Điều kiện | Khác biệt |
|---|---|---|
| high | desktop, `devicePixelRatio` ≤ 2, không coarse pointer | pixelRatio ≤ 1.75, kính transmission, bloom + outline + SMAA, hạt 600 |
| medium | laptop yếu / fps < 45 trong 3 s đầu | pixelRatio 1.25, kính opacity, tắt bloom, outline → emissive |
| low | mobile / fps < 28 | pixelRatio 1, bỏ đạo cụ phụ (xe đẩy, ống kỹ thuật), hạt 200, không postprocess |
- Theo dõi fps trung bình 2 s; tự hạ tier (không tự nâng).

### 6.3 Hiệu năng
- `InstancedMesh`: đèn trần, ô sàn đục lỗ (nếu là mesh), vòi air shower, viên kim loại, lọ.
- Gộp geometry tĩnh theo vật liệu; tránh > 1 PointLight/khu (khu 02 dùng 1 amber).
- Texture canvas ≤ 1024 px; chia sẻ texture nhãn theo atlas nếu nhiều.
- Chỉ animate mô hình trong tầm nhìn (frustum check đơn giản theo khu hiện tại ± 1).
- Tạm dừng render khi `document.hidden`.

### 6.4 (Tuỳ chọn sau) GLB thật
Nếu người dùng muốn "thật hơn nữa" cho 2–3 thiết bị lớn: dùng `GLTFLoader` + `meshopt`, chỉ model **CC0** (Poly Haven / tự dựng Blender), mỗi file ≤ 500 KB, lazy-load theo khu. **Không làm trong v2 trừ khi người dùng đồng ý.**

---

## 7. Giao diện (UI) thay đổi
- Bỏ `#srIntro` (màn bắt đầu) → thay bằng overlay tải mỏng (logo + progress, tự ẩn).
- Thanh nav dưới: thêm nút ⏸/▶ autoplay + vòng tiến trình thời gian dừng trên nút "Tiếp".
- Panel khu: thêm danh sách sản phẩm (chip/nút) — vừa để a11y vừa để bấm nhanh trên mobile.
- Tooltip sản phẩm mới (`.sr-tip`): nền trắng kính mờ, viền màu khu bên trái **mảnh 3px** (tránh viền dày một bên), tiêu đề `Be Vietnam Pro 700`, thông số `Geist`, 2 nút.
- Toast gợi ý thao tác (1 lần/phiên, lưu `sessionStorage`).
- Giữ: top bar (Trang chủ / brand / VI-EN), `setViewOffset` chừa panel, fallback gallery, `[hidden]{display:none!important}`, transition chỉ dùng transform/opacity (hook thiết kế `impeccable` bắt lỗi animate width/height).

---

## 8. Kế hoạch triển khai theo giai đoạn

**Giai đoạn 1 — Tái cấu trúc & luồng mới (nền móng)**
1. Tách `assets/js/showroom.js` thành các module §6.1 (giữ hành vi v1 chạy được sau mỗi bước).
2. Bỏ màn bắt đầu, thêm overlay tải + autoplay + ⏸/▶ + tự tạm dừng khi tương tác; `?stop=` vào thẳng & tạm dừng.
3. Chụp kiểm tra 8 điểm dừng (desktop + mobile).

**Giai đoạn 2 — Phòng sạch chi tiết**
4. `materials.js`: texture inox xước, sàn đục lỗ, FFU, coving; kính physical theo tier.
5. `room.js`: lễ tân, gowning, air shower có đèn interlock, magnehelic, particle counter, chase wall + ống khí, cửa sổ quan sát, vạch sàn, EMO, bình CO₂, tháp đèn.
6. Bóng giả dưới vật, bloom nhẹ (tier high).

**Giai đoạn 3 — 30 mô hình sản phẩm**
7. Factory theo nhóm (`products/*.js`) + `displays.js` (quầy, tủ, bàn, plaque).
8. Thay thẻ ảnh bằng mô hình; bố trí lại mỗi khu theo §5.2; cập nhật khung camera từng khu.

**Giai đoạn 4 — Hover/chạm & dữ liệu**
9. Tra SKU thật cho 30 sản phẩm → `data.js` (ghi rõ món nào không có SKU).
10. `interact.js` + tooltip + highlight + a11y list; mobile bottom-sheet.

**Giai đoạn 5 — Tối ưu, kiểm thử, bàn giao**
11. Tier chất lượng + đo fps; đạt ngân sách §2 (G5).
12. Test: Phụ lục A (desktop 1440×860, mobile 390×844, EN, mọi `?stop=`, hover từng khu, không lỗi console), reduced-motion, no-WebGL fallback (chạy Chrome với `--disable-webgl`).
13. Chạy local cho người dùng xem (`python -m http.server 8080`), **chờ duyệt rồi mới commit/push** (người dùng sẽ nói "commit push").

Mỗi giai đoạn xong: báo người dùng ngắn gọn bằng tiếng Việt + ảnh chụp chính, hỏi trước khi sang giai đoạn kế nếu có thay đổi hướng.

---

## 9. Câu hỏi còn mở (hỏi người dùng khi bắt đầu, có mặc định)
1. Thời gian dừng mỗi khu khi tự tham quan? — **mặc định 8 s**.
2. Có muốn hình người (nhân viên mặc bunny suit) đứng trong phòng không? — **mặc định không** (chỉ bộ đồ treo).
3. Tooltip có kèm ảnh thật nhỏ của sản phẩm không? — **mặc định không**.
4. Click mô hình mở link cùng tab hay tab mới? — **tab mới**.
5. Có chấp nhận dùng GLB CC0 cho vài thiết bị lớn (§6.4)? — **mặc định không**.

---

## Phụ lục A — Script kiểm thử CDP (`tools/showroom-test/cdp.mjs`)

```js
// node cdp.mjs <port> <url> <out.png> <w> <h> <mobile 0|1> [mouseX mouseY] [waitMs] [click 0|1]
import fs from "node:fs";
const [port, url, out, w, h, mobile, mx, my, waitMs, click] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.consoleAPICalled" || m.method === "Runtime.exceptionThrown") logs.push(JSON.stringify(m.params).slice(0, 300));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +w, height: +h, deviceScaleFactor: mobile === "1" ? 2 : 1, mobile: mobile === "1" });
if (mobile === "1") await send("Emulation.setTouchEmulationEnabled", { enabled: true });
await send("Page.enable");
await send("Page.navigate", { url });
await sleep(+(waitMs || 9000));
if (mx) {
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: +mx, y: +my, pointerType: "mouse" });
  if (click === "1") for (const type of ["mousePressed", "mouseReleased"])
    await send("Input.dispatchMouseEvent", { type, x: +mx, y: +my, button: "left", clickCount: 1, pointerType: "mouse" });
  await sleep(1200);
}
const shot = await send("Page.captureScreenshot", { format: "png" });
fs.writeFileSync(out, Buffer.from(shot.result.data, "base64"));
console.log("saved", out, logs.filter((l) => !/GPU stall/.test(l)).join("\n"));
ws.close(); process.exit(0);
```

Khởi động Chrome kiểm thử (Git Bash):
```bash
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --use-gl=angle --use-angle=swiftshader \
  --enable-unsafe-swiftshader --ignore-gpu-blocklist --remote-debugging-port=9333 \
  --user-data-dir="<scratchpad>/chr" about:blank &
node tools/showroom-test/cdp.mjs 9333 "http://127.0.0.1:8080/showroom.html?lang=vi&stop=3" out.png 1440 860 0
```
Dọn dẹp (PowerShell): chỉ dừng `chrome.exe` có `CommandLine` chứa đường dẫn scratchpad và `python` có `http.server`.
