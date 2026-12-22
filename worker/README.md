# خدمة الطلبات (Cloudflare Worker)

الخدمة دي بتخلي الكمية تنقص لوحدها أول ما الزبون يبعت الطلب على واتساب، وبتسجل الطلب في `data/orders.json` كـ "مستني".
مفتاح GitHub بيتحفظ جوه الخدمة بس، ومش بيظهر في صفحة المتجر.

## التشغيل
1. اعمل حساب مجاني على https://dash.cloudflare.com/sign-up
2. من **Workers & Pages** اضغط **Create** ثم **Start with Hello World**، وسمّيها `alabasta-orders` واضغط **Deploy**.
3. اضغط **Edit code**، امسح الكود اللي هناك، والصق محتوى `worker.js` كله، واضغط **Deploy**.
4. من **Settings** ثم **Variables and Secrets** اضغط **Add**: النوع **Secret**، الاسم `GITHUB_TOKEN`، والقيمة مفتاح GitHub (Contents: Read and write على مستودع Alabasta). واضغط **Deploy**.
5. انسخ رابط الخدمة (شكله `https://alabasta-orders.<اسمك>.workers.dev`) والصقه في لوحة الإدارة، في **بيانات المتجر**، خانة **رابط خدمة الطلبات**، واضغط **اختبار** ثم **حفظ البيانات**.
