# NabdEffect

برنامج ويندوز مفتوح المصدر يحوّل صوت الحلقة إلى إفيكت موجة النبض (ECG)
للمونتاج: ترفع الصوت، فيتحرك خط النبض معه، وتصدّر فيديو MP4 جاهزًا
لبرامج المونتاج. كل شيء يعمل على جهازك بدون إنترنت، والصوت لا يغادر الجهاز.

Open-source Windows app that turns episode audio into the Nabd ECG pulse
effect for video editing. Fully offline; audio never leaves the device.

> النسخة الرسمية الوحيدة المعتمدة هي إصدارات مستودع lifecommittee هذا
> (وموقّعة رقميًا متى توفر التوقيع). أي نسخة من مصدر آخر غير معتمدة.
> The only official releases are those published from this lifecommittee
> repository. Copies from other sources are not approved.

## المزايا

- 6 مسارات لونية + مسار ثانٍ متدرج للحلقة المزدوجة
- مقاسات 16:9 و9:16 ومربع، وجودات 720p / 1080p / 2K / 4K
- معدلات إطارات 30 / 60 / 120 (120 للمونتاج والأرشفة؛ المنصات تعرض 60 كحد أقصى)
- تصدير MP4 حقيقي (H.264 + AAC)، خلفية كروما خضراء، غلاف PNG
- سحب وإفلات، تحديد مقطع بالثواني، اختصارات، حفظ آخر إعدادات محليًا
- شعارات رعاة اختيارية (PNG/JPG/SVG، حتى ٦): لكل شعار تفعيل/إيقاف ومكان
  (زوايا/وسط/سحب حر) وحجم وشفافية وتوقيت ظهور (طول المقطع/البداية/النهاية/
  البداية والنهاية بمدة قابلة للضبط)، تُحفظ محليًا ولا تُرفع لأي مكان
- خفيف على المعالج والذاكرة: معاينة خفيفة وطبقات رسم مخزّنة،
  وتصدير 4K/120 إطارًا إطارًا متدفقًا إلى الترميز دون تجميع الإطارات في الذاكرة

## الأمان

- لا اتصال بالشبكة إطلاقًا (محظور داخل الكود نفسه)، لا جمع بيانات،
  لا تثبيت على النظام، ولا كتابة إلا ملف الفيديو الذي تختار مكانه
  وملفات مؤقتة أثناء التصدير وإعداداتك الأخيرة محليًا.
- قد يظهر تحذير SmartScreen لأن البرنامج غير موقّع رقميًا بعد؛
  تحقق بفحص Windows Defender وبمقارنة بصمة SHA256 المنشورة مع كل إصدار.
- مكوّنات تنفيذية: Electron (MIT) وFFmpeg essentials من gyan.dev (GPL،
  رخصته مرفقة مع الإصدارات). لا يحتوي هذا المستودع العام أي شعارات أو أصول هوية بصرية لأي جهة؛ العلامة الظاهرة نبض عام محايد، والخطوط خطوط نظام.

## البناء من المصدر

```bash
npm ci
# ضع ffmpeg.exe (إصدار essentials من gyan.dev) في bin/ffmpeg.exe
# ورخصته في bin/FFMPEG-LICENSE.txt
npm run pack-win   # ينتج dist/NabdEffect-win32-x64
```

أو شغّل نسخة التطوير: `npm start`

## Code signing policy

Free code signing provided by SignPath.io, certificate by SignPath Foundation
(pending approval — التوقيع المجاني قيد الطلب).

- Only artifacts built by GitHub Actions from this public repository are
  submitted for signing; locally built binaries are never signed.
- Every release requires manual approval before signing.
- Committers/reviewers: the lifecommittee maintainers of this repository.

## الرخصة والعلامة

الكود برخصة MIT (LICENSE). اسم «إذاعة نبض» و«لجنة جودة الحياة»
وشعاراتهما وهويتهما محفوظة للجنة وغير مرخّصة مع الكود — انظر TRADEMARK.md.
أي فرع معدّل يجب أن يغيّر الاسم والشعار ولا يدّعي تمثيل اللجنة.


> ملاحظة تسلسل: يبقى هذا المستودع كودًا نظيفًا دون هوية أي جهة حتى يكتمل التوقيع الرقمي؛ إضافة الهوية للنسخة الرسمية خطوة لاحقة بعد التوقيع.
