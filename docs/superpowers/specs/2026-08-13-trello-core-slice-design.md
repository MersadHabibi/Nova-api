# Nova API — اسلایس هسته Trello

تاریخ: 2026-08-13  
وضعیت: در انتظار تأیید برای پیاده‌سازی

## هدف

API بک‌اند Nova را از مدل داده فعلی به یک اسلایس قابل استفاده شبیه Trello برساند: احراز هویت، ورک‌اسپیس، برد، ستون، کارت (هسته کانبان)، نقش‌ها، و دعوت (ایمیلی + لینک عمومی بدون SMTP).

## خارج از اسکوپ

- لیبل، مسئول کارت، due date، کامنت، چک‌لیست، پیوست، کاور
- SMTP / ارسال ایمیل واقعی
- Refresh token
- تغییر owner ورک‌اسپیس
- ستون پیش‌فرض هنگام ساخت برد (برد خالی ساخته می‌شود)
- تست واحد و e2e (طبق درخواست)

## معماری

NestJS + TypeORM + Postgres. الگوی موجود حفظ می‌شود: `controller → service → repository`.

| ماژول | مسئولیت |
|---|---|
| `Auth` | ثبت‌نام، لاگین، صدور JWT |
| `Users` | `GET /users/me`؛ `GET /users` و `POST /users` عمومی حذف می‌شوند |
| `Access` | تشخیص نقش ورک‌اسپیس/برد؛ استفاده توسط سرویس‌های دامنه |
| `Workspaces` | CRUD ورک‌اسپیس و اعضای آن |
| `Boards` | CRUD برد و اعضای برد |
| `Columns` | CRUD ستون و تغییر ترتیب |
| `Cards` | CRUD کارت، جابه‌جایی بین ستون‌ها، تغییر ترتیب |
| `Invites` | دعوت ایمیلی یک‌بارمصرف و لینک عمومی |

جریان درخواست: `Authorization: Bearer <jwt>` → گارد JWT → سرویس دامنه → `AccessService` → repository.

رمز عبور با bcrypt هش می‌شود (`passwordHash`). JWT فقط access token است، اعتبار **۷ روز** (چون refresh token نیست). Payload: `{ sub: userId }`. Secret از `JWT_SECRET` در env خوانده می‌شود.

پکیج‌های جدید مورد نیاز: `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `bcrypt`, و typeهای مربوط.

## نقش‌ها و دسترسی

نقش ورک‌اسپیس: `owner | admin | member`  
نقش برد: `admin | member`

هر ورک‌اسپیس دقیقاً یک `owner` دارد: سازنده. نقش owner از طریق API عوض نمی‌شود و owner خودش را حذف نمی‌کند.

عضویت برد فقط از طریق `WorkspaceMemberBoard` است و به `WorkspaceMember` وصل است. اگر کسی دعوت برد را بپذیرد و عضو ورک‌اسپیس نباشد، همزمان به‌عنوان `member` ورک‌اسپیس و عضو برد اضافه می‌شود. اگر از قبل عضو ورک‌اسپیس باشد، نقش ورک‌اسپیس‌اش عوض نمی‌شود.

`owner` و `admin` ورک‌اسپیس همه بردهای آن ورک‌اسپیس را می‌بینند و مدیریت می‌کنند، حتی بدون ردیف در `WorkspaceMemberBoard`. `member` ورک‌اسپیس فقط بردهایی را می‌بیند که به آن‌ها دعوت شده (یا خودش ساخته).

### ورک‌اسپیس

| کار | owner | admin | member |
|---|---|---|---|
| ویرایش عنوان | بله | بله | خیر |
| حذف ورک‌اسپیس | بله | خیر | خیر |
| دعوت / تغییر نقش / حذف عضو | بله | بله، جز دست‌زدن به owner | خیر |
| ساخت برد | بله | بله | بله |
| دیدن همه بردها | بله | بله | فقط دعوت‌شده‌ها |
| ساخت دعوت ایمیل/لینک ورک‌اسپیس | بله | بله | خیر |

### برد

دسترسی به برد = عضویت برد **یا** owner/admin ورک‌اسپیس.

| کار | WS owner/admin یا board admin | board member |
|---|---|---|
| ویرایش / حذف برد | بله | خیر |
| مدیریت اعضا و دعوت برد | بله | خیر |
| ستون و کارت (CRUD، ترتیب، جابه‌جایی) | بله | بله |

افزودن مستقیم به برد با `POST /boards/:id/members` فقط وقتی مجاز است که آن کاربر **از قبل عضو همان ورک‌اسپیس** باشد. در غیر این صورت باید دعوت ایمیل یا لینک استفاده شود.

عضو می‌تواند خودش را از برد یا ورک‌اسپیس حذف کند، مگر owner ورک‌اسپیس.

## مدل داده

Entityهای فعلی می‌مانند. تغییرات:

### روی موجود

- `BoardColumn.position: int` — ترتیب داخل یک برد، از ۰
- `Card.position: int` — ترتیب داخل یک ستون، از ۰
- یکتایی `workspace_members (userId, workspaceId)`
- یکتایی `workspace_member_boards (workspaceMemberId, boardId)`
- نقش‌ها `varchar(50)` می‌مانند؛ مقادیر مجاز فقط در DTO/سرویس enforce می‌شوند

حذف آبشاری:

- حذف ورک‌اسپیس → اعضا، بردها، دعوت‌های آن
- حذف برد → ستون‌ها، کارت‌ها، عضویت برد، دعوت‌های برد
- حذف ستون → کارت‌های آن ستون
- حذف عضو ورک‌اسپیس → ردیف‌های `WorkspaceMemberBoard` او

### ترتیب کانبان

کلاینت ایندکس ۰-مبنا می‌فرستد. سرور در یک تراکنش siblingها را جابه‌جا می‌کند.

- ساخت ستون/کارت: `position = count` (انتهای لیست)
- `PATCH` ستون با `position`
- `PATCH` کارت با `position` و اختیاری `columnId` (انتقال بین ستون‌های **همان برد**)
- انتقال به برد دیگر مجاز نیست

### `email_invites` (یک‌بارمصرف)

| فیلد | معنی |
|---|---|
| `token` | رشته تصادفی URL-safe، یکتا |
| `email` | ایمیل دعوت‌شونده |
| `workspaceId` | همیشه پر |
| `boardId` | خالی = دعوت ورک‌اسپیس؛ پر = دعوت برد |
| `role` | برای ورک‌اسپیس: `admin` یا `member`؛ برای برد: `admin` یا `member` |
| `invitedByUserId` | دعوت‌کننده |
| `expiresAt` | ساخته‌شده + ۷ روز |
| `acceptedAt` | null تا پذیرفته شود |

قید: در هر لحظه حداکثر یک دعوت **pending** (پذیرفته‌نشده و منقضی‌نشده) برای ترکیب `(email, workspaceId, boardId)`.

پذیرش: کاربر باید JWT داشته باشد و `user.email` با `invite.email` یکی باشد (case-insensitive).

### `invite_links` (چندبارمصرف تا revoke)

| فیلد | معنی |
|---|---|
| `token` | رشته تصادفی URL-safe، یکتا |
| `workspaceId` | همیشه پر |
| `boardId` | خالی = لینک ورک‌اسپیس |
| `role` | پیش‌فرض `member`؛ همان محدودیت‌های بالا (owner ساخته نمی‌شود) |
| `createdByUserId` | سازنده |
| `revokedAt` | null = فعال |

حداکثر **یک لینک فعال** per ورک‌اسپیس و per برد. `POST` لینک جدید، لینک فعال قبلی را revoke می‌کند.

SMTP نیست. پاسخ ساخت دعوت شامل `token` و `acceptPath: "/invites/{token}/accept"` است. فرانت URL کامل را می‌سازد.

`GET /invites/:token` بدون JWT است و فقط پیش‌نمایش می‌دهد: نوع (`email` | `link`)، هدف (`workspace` | `board`)، عنوان ورک‌اسپیس/برد، نقش. برای دعوت ایمیلی ایمیل دعوت‌شونده برگردانده نمی‌شود.

## API

همه مسیرها به‌جز موارد مشخص‌شده JWT می‌خواهند. `passwordHash` هرگز در پاسخ نیست.

### Auth / User

- `POST /auth/register` `{ email, username, password }` — password حداقل ۸ کاراکتر؛ username ۳ تا ۵۰ کاراکتر؛ email و username یکتا؛ بعد از ثبت‌نام همان شکل login برمی‌گردد: `{ accessToken, user }`
- `POST /auth/login` `{ email, password }` → `{ accessToken, user }`
- `GET /users/me`

`user` در پاسخ: `{ id, email, username }`

### Workspaces

- `POST /workspaces` `{ title }` — سازنده owner
- `GET /workspaces` — ورک‌اسپیس‌هایی که کاربر عضو است
- `GET /workspaces/:id`
- `PATCH /workspaces/:id` `{ title }`
- `DELETE /workspaces/:id`
- `GET /workspaces/:id/members` — هر عضو ورک‌اسپیس
- `PATCH /workspaces/:id/members/:userId` `{ role }` — `owner` به‌عنوان نقش مقصد رد می‌شود
- `DELETE /workspaces/:id/members/:userId`

### Boards

- `POST /workspaces/:workspaceId/boards` `{ title }` — سازنده `board admin` در `WorkspaceMemberBoard`
- `GET /workspaces/:workspaceId/boards` — فیلتر دسترسی
- `GET /boards/:id` — شکل تو در تو برای UI کانبان:

```json
{
  "id": 1,
  "workspaceId": 1,
  "title": "Sprint",
  "columns": [
    {
      "id": 1,
      "title": "Todo",
      "position": 0,
      "cards": [
        { "id": 1, "title": "Setup", "description": null, "position": 0 }
      ]
    }
  ]
}
```

- `PATCH /boards/:id` `{ title }`
- `DELETE /boards/:id`
- `GET /boards/:id/members` — هر کس که به برد دسترسی دارد
- `POST /boards/:id/members` `{ email, role }` — فقط اگر آن ایمیل از قبل عضو ورک‌اسپیس باشد؛ اگر کاربر وجود ندارد `404`؛ اگر عضو ورک‌اسپیس نیست `400`
- `PATCH /boards/:id/members/:userId` `{ role }`
- `DELETE /boards/:id/members/:userId`

### Columns / Cards

- `POST /boards/:boardId/columns` `{ title }`
- `PATCH /columns/:id` `{ title?, position? }`
- `DELETE /columns/:id`
- `POST /columns/:columnId/cards` `{ title, description? }`
- `GET /cards/:id`
- `PATCH /cards/:id` `{ title?, description?, columnId?, position? }`
- `DELETE /cards/:id`

### Invites

- `POST /workspaces/:id/invites/email` `{ email, role }`
- `POST /workspaces/:id/invites/link` `{ role? }` — پیش‌فرض `member`
- `DELETE /workspaces/:id/invites/link` — لینک فعال را revoke می‌کند
- همان سه مسیر روی `/boards/:id/invites/...`
- `GET /invites/:token` — عمومی
- `POST /invites/:token/accept` — JWT

اگر دعوت‌شونده از قبل عضو هدف باشد: ساخت دعوت `409`، پذیرش هم `409`.

## خطاها

| کد | معنی |
|---|---|
| `400` | اعتبارسنجی DTO، دعوت منقضی، لینک revokeشده، `columnId` مال برد دیگر، نقش `owner` در دعوت |
| `401` | بدون JWT / JWT نامعتبر |
| `403` | منبع را می‌بیند ولی این عمل مجاز نیست |
| `404` | پیدا نشد، یا حق دیدن ندارد (مثلاً member و برد دعوت‌نشده) |
| `409` | عضو تکراری، دعوت pending تکراری، owner آخر، لینک/دعوت قبلاً پذیرفته‌شده برای همان هدف |

لاگین با ایمیل/رمز غلط: `401` (جزئیات جدا برای وجود ایمیل داده نمی‌شود).

## قوانین لبه قفل‌شده

- انتقال کارت فقط بین ستون‌های همان برد
- دعوت ورک‌اسپیس نمی‌تواند نقش `owner` بدهد
- یکتایی ایمیل و username هنگام register
- مقایسه ایمیل دعوت و login case-insensitive است
- `GET /workspaces/:id` برای غیرعضو: `404`
- برد بدون ستون مجاز است
- `title` ورک‌اسپیس/برد/ستون/کارت: الزامی، حداکثر ۲۵۵
- `description` کارت: اختیاری، text، می‌تواند null شود

## سازگاری با کد فعلی

- Entityهای TypeORM در `src/database/entities` پایه هستند
- `UsersModule` از CRUD عمومی به پروفایل لاگین‌شده تغییر می‌کند
- `CreateUserDto` فعلی فقط `email` دارد و با register جایگزین می‌شود
- `synchronize: false` می‌ماند؛ اسکیما با `npm run db:generate` / `db:migrate`
- Drizzle دیگر استفاده نمی‌شود
