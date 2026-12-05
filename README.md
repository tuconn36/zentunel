# 🚀 Dự án giao diện người dùng V2Board / Xboard

Một dự án giao diện người dùng V2Board / Xboard đẹp mắt, hiện đại, được phát triển dựa trên Vue 3

---

## ✨ Tính năng

- 🎨 Thiết kế giao diện đẹp mắt, tối giản và tinh tế  
- 🌓 Hỗ trợ chuyển đổi giữa giao diện sáng và tối  
- 🌍 Tích hợp hỗ trợ đa ngôn ngữ (tiếng Trung/tiếng Anh)  
- 📱 Thiết kế responsive, tương thích với nhiều loại thiết bị  
- 🔒 Hệ thống xác thực đăng nhập đầy đủ  
- 🚀 Cấu trúc mã nguồn theo mô-đun, dễ bảo trì và mở rộng  

---

## 🧩 Công nghệ sử dụng

| Công nghệ      | Mô tả                              |
|----------------|------------------------------------|
| Vue 3          | Framework JavaScript linh hoạt     |
| Vue Router     | Trình quản lý định tuyến chính thức|
| Vuex           | Giải pháp quản lý trạng thái       |
| Axios          | HTTP client dựa trên Promise       |
| Sass           | Bộ tiền xử lý CSS                  |
| Vue I18n       | Giải pháp đa ngôn ngữ              |

---

## 📂 Cấu trúc dự án

src/
├── api/                # Các API
├── assets/             # Tài nguyên tĩnh
│   └── styles/         # Các tệp kiểu dáng
│       ├── base/       # Kiểu dáng cơ bản
│       ├── components/ # Kiểu dáng thành phần
│       └── layouts/    # Kiểu dáng bố cục
├── components/         # Các thành phần dùng chung
├── composables/        # API kết hợp
├── i18n/               # Đa ngôn ngữ
│   └── locales/        # Các gói ngôn ngữ
├── router/             # Cấu hình định tuyến
├── store/              # Kho lưu trữ Vuex
├── utils/              # Các hàm tiện ích
└── views/              # Giao diện các trang


---
## ⚙️ Cấu hình tùy chỉnh

Có thể thay đổi màu giao diện, URL cơ sở của API và các cấu hình khác trong tệp `src/config/index.js`.

### Cấu hình Xboard

Khi sử dụng Xboard, hãy đặt loại bảng điều khiển thành `Xboard` và đảm bảo địa chỉ API kết thúc bằng `/api/v1`:

```js
PANEL_TYPE: 'Xboard',
API_CONFIG: {
  urlMode: 'auto',
  autoConfig: {
    useSameProtocol: true,
    appendApiPath: true,
    apiPath: '/api/v1'
  }
}
```

Các phiên bản Xboard mới hỗ trợ đổi thẻ quà tặng. Để hiển thị mục này, hãy đặt
`PROFILE_CONFIG.showGiftCardRedeem` thành `true`.

---
## 🛠️ Bắt đầu sử dụng

### 1️⃣ Cài đặt các gói phụ thuộc
```bash
npm install
```

### 2️⃣ Chạy trong môi trường phát triển
```bash
npm run serve
```

### 3️⃣ Build cho môi trường sản xuất
```bash
npm run build
```

---


## 🌎 Trình duyệt được hỗ trợ

✅ Chrome  
✅ Firefox  
✅ Safari  
✅ Edge  
✅ Các trình duyệt hiện đại khác  

---

## 💖 Hỗ trợ phát triển dự án

Nếu bạn yêu thích dự án này hoặc thấy dự án hữu ích, hãy cân nhắc tài trợ để hỗ trợ tác giả tiếp tục phát triển 🙏

> ❤️ Sự hỗ trợ của bạn là động lực lớn nhất để tác giả tiếp tục cải thiện và duy trì dự án!

---

## 🕊️ Mã nguồn mở muôn năm!

Dự án này được phát hành theo giấy phép mã nguồn mở MIT License.  
Hoan nghênh bạn gửi PR, tạo Issue hoặc tặng Star ⭐ để hỗ trợ dự án.

_Cảm ơn tất cả những người ủng hộ mã nguồn mở, giúp thế giới tự do và tốt đẹp hơn._
