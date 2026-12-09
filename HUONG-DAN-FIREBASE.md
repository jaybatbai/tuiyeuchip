# Hướng dẫn bật khoá mật khẩu thật (Firebase Authentication)

Trước đây mật khẩu được kiểm tra ngay trên trình duyệt và nằm lẫn trong dữ liệu Firestore.
Ai mở DevTools (F12) cũng đọc được mật khẩu và toàn bộ dữ liệu, không cần nhập gì.
Giờ mật khẩu do Firebase giữ, và Firestore chỉ cho 2 tài khoản của hai bạn đọc/ghi.

Làm đủ 4 bước dưới đây **trước khi** đẩy code mới lên, nếu không trang sẽ không mở được.

## 1. Bật đăng nhập bằng Email/Password

Firebase Console → dự án `tuiyeuchip-b8f34` → **Authentication** → **Sign-in method**
→ **Email/Password** → **Enable** → Save.

## 2. Tạo 2 tài khoản

**Authentication** → **Users** → **Add user**:

| Email (chỉ là tên đăng nhập)  | Password                                                  |
|-------------------------------|-----------------------------------------------------------|
| `khang@tuiyeuchip.app`          | Mật khẩu riêng của anh, **6–8 ký tự chữ/số** (VD: `chip2025`) |
| `chip@tuiyeuchip.app`         | Mã của em, **tối thiểu 6 ký tự** (VD: `676767`), hoặc ngày yêu nhau dạng 8 số `ddmmyyyy` (VD: `01012025`) |

> Mật khẩu cũ `1234` quá ngắn, Firebase bắt buộc tối thiểu 6 ký tự.
> Muốn đổi email thì sửa `AUTH_EMAILS` ở đầu `core.js` cho khớp.

## 3. Tắt tự đăng ký tài khoản

**Authentication** → **Settings** → **User actions** → bỏ tích **Enable create (sign-up)** → Save.
Như vậy người lạ không tự tạo được tài khoản mới.

## 4. Khoá Firestore Rules

**Firestore Database** → **Rules** → dán đoạn này → **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /scrapbooks/{docId} {
      allow read, write: if request.auth != null
        && request.auth.token.email in ['khang@tuiyeuchip.app', 'chip@tuiyeuchip.app'];
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Lưu ý

- Nếu mật khẩu của em là ngày yêu nhau thì nhập liền 8 số, VD `01012025`.
  Đổi ngày yêu nhau trong Bảng Điều Khiển xong thì nhớ đổi luôn mật khẩu của `chip@tuiyeuchip.app`.
- Mã đủ 8 ký tự thì trang tự mở; mã 6–7 ký tự thì bấm **Mở Phong Bì** hoặc Enter.
- **Đổi mật khẩu của anh**: dùng ô "Đổi mật khẩu" trong Cài đặt hồ sơ như trước.
- `apiKey` trong `core.js` để công khai là bình thường với Firebase. Thứ bảo vệ dữ liệu là Rules ở bước 4.
- Lần lưu đầu tiên sau khi cập nhật sẽ tự xoá trường `adminPassword` cũ khỏi dữ liệu.
