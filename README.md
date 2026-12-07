# Road to Hokage

Ứng dụng web học kết ấn 12 con giáp và thi triển nhẫn thuật Naruto thời gian thực ngay trên trình duyệt bằng camera AI.

## Tính năng chính

- **Nhận diện ấn thủ AI thời gian thực**: Kết hợp **MediaPipe Hand Landmarker** (phát hiện khung bàn tay và khớp ngón tay) với mô hình phân loại **TensorFlow.js** từ dự án [ben-tiki/naruto-handsign-recognition](https://github.com/ben-tiki/naruto-handsign-recognition).
- **Quy tắc công nhận chính xác**:
  - Chỉ công nhận ấn hợp lệ khi độ chính xác AI **trên 30%** (`> 0.30`).
  - Giữ đúng ấn mục tiêu trong **2.0 giây** để khóa ấn và tự động chuyển sang ấn tiếp theo trong chuỗi nhẫn thuật.
- **Hiệu ứng kết ấn & nhẫn thuật**:
  - Mỗi khi hoàn thành một ấn, chữ Hán màu đỏ tương ứng cùng vòng ấn chú sẽ phóng to ở giữa màn hình rồi mờ dần.
  - Hoàn tất toàn bộ chuỗi ấn sẽ kích hoạt hiệu ứng chiêu thức trên Canvas theo 7 hệ (Hỏa, Lôi, Thủy, Phong, Thổ, Băng, Ảnh) kèm âm thanh.
- **Hướng dẫn trực quan 12 Con Giáp**: Hiển thị hình ảnh thực tế cách đặt tay, mô tả chi tiết và mẹo đặt tay trước camera cho từng ấn.
- **Chế độ mô phỏng không cần camera**: Cho phép thử chuỗi nhẫn thuật và kiểm tra ngưỡng độ chính xác `> 30%` / thời gian giữ `2.0s` ngay trên thiết bị không có webcam.

## Bảng 12 Ấn Thủ Theo 12 Con Giáp

| STT | Con Giáp | Hán Tự | Tên Tiếng Nhật | Nhãn Mô Hình |
| :-: | :--- | :-: | :--- | :--- |
| 01 | Tý (Chuột) | 子 | Ne | `Ne` |
| 02 | Sửu (Trâu) | 丑 | Ushi | `Ushi` |
| 03 | Dần (Hổ) | 寅 | Tora | `Tora` |
| 04 | Mão (Mèo) | 卯 | U | `U` |
| 05 | Thìn (Rồng) | 辰 | Tatsu | `Tatsu` |
| 06 | Tỵ (Rắn) | 巳 | Mi | `Mi` |
| 07 | Ngọ (Ngựa) | 午 | Uma | `Uma` |
| 08 | Mùi (Dê) | 未 | Yagi | `Release` |
| 09 | Thân (Khỉ) | 申 | Saru | `Saru` |
| 10 | Dậu (Gà) | 酉 | Tori | `Tori` |
| 11 | Tuất (Chó) | 戌 | Inu | `Inu` |
| 12 | Hợi (Lợn) | 亥 | I | `I` |

## Công nghệ sử dụng

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide Icons
- **AI / Computer Vision**: `@mediapipe/tasks-vision`, `@tensorflow/tfjs`
- **Hiệu ứng & Âm thanh**: HTML5 Canvas 2D VFX, Web Audio API

## Cài đặt và chạy cục bộ

Yêu cầu **Node.js 22+**:

```bash
# Cài đặt thư viện
npm install --legacy-peer-deps

# Chạy môi trường phát triển (http://localhost:3000)
npm run dev
```

Các lệnh kiểm tra khác:

```bash
# Kiểm tra kiểu TypeScript
npm run lint

# Chạy unit test cho bộ máy nhận diện
npx tsx --test src/engine/recognitionState.test.ts

# Build bản production
npm run build
```

## Deploy lên GitHub Pages

Dự án đã cấu hình sẵn workflow tự động tại `.github/workflows/deploy.yml` cùng `base: './'` trong `vite.config.ts`:

1. Đẩy mã nguồn lên nhánh `main` của repository trên GitHub.
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Mỗi lần push lên nhánh `main`, GitHub Actions sẽ tự động build và xuất bản website lên GitHub Pages.

## Ghi công

- Mô hình nhận diện ấn thủ, ảnh hướng dẫn gốc và tài nguyên nhẫn thuật được tham chiếu từ [ben-tiki/naruto-handsign-recognition](https://github.com/ben-tiki/naruto-handsign-recognition).
