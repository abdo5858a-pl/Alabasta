/* Admin-only strings, merged into App.STR. */
Object.assign(App.STR.ar, {
  adminTitle: 'لوحة الإدارة', viewStore: 'عرض المتجر', logout: 'تسجيل خروج',
  loginTitle: 'دخول صاحب المتجر', loginIntro: 'التعديلات بتتحفظ مباشرة في مستودع GitHub بتاعك. محتاج مفتاح وصول (Token) من GitHub مرة واحدة.',
  owner: 'اسم حسابك على GitHub', repo: 'اسم المستودع', branch: 'الفرع', token: 'مفتاح الوصول (Token)',
  remember: 'افتكرني على الجهاز ده', loginBtn: 'دخول', checking: 'جاري التحقق...',
  howToken: 'إزاي أعمل مفتاح الوصول؟', openTokenPage: 'افتح صفحة إنشاء المفتاح على GitHub',
  step1: 'افتح صفحة إنشاء المفتاح من الزرار تحت.',
  step2: 'اكتب أي اسم، واختار مدة الصلاحية، وفي Repository access اختار Only select repositories واختار مستودع المتجر.',
  step3: 'من Permissions ثم Repository permissions اختار Contents وخليها Read and write.',
  step4: 'اضغط Generate token، وانسخ المفتاح والصقه هنا. متشاركهوش مع حد.',
  badToken: 'المفتاح غلط أو انتهت صلاحيته.', notFound: 'المستودع مش موجود أو المفتاح مالوش صلاحية عليه.',
  noPush: 'المفتاح ده مالوش صلاحية كتابة. فعّل Contents: Read and write.', netErr: 'مشكلة في الاتصال. جرب تاني.',
  newProduct: '+ منتج جديد', products: 'المنتجات', addProduct: 'إضافة منتج', editProduct: 'تعديل منتج', storeInfo: 'بيانات المتجر',
  statTotal: 'كل المنتجات', statAvail: 'متوفر', statOut: 'نفد', statCats: 'تصنيفات',
  deployNote: 'أي تعديل بيتحفظ فورا هنا، وبيظهر للزباين في المتجر خلال دقيقة أو اتنين.',
  searchAdmin: 'ابحث في منتجاتك...', noProducts: 'مفيش منتجات لسه. اضغط "منتج جديد" وابدأ.',
  nameAr: 'اسم المنتج (عربي)', nameEn: 'اسم المنتج (English)', descAr: 'الوصف (عربي)', descEn: 'الوصف (English)',
  catAr: 'التصنيف (عربي)', catEn: 'التصنيف (English)', price: 'السعر', oldPrice: 'السعر قبل الخصم (اختياري)',
  image: 'صورة المنتج', removeImage: 'إزالة الصورة', availLbl: 'متوفر في المخزن',
  save: 'حفظ المنتج', cancel: 'إلغاء', saving: 'جاري الحفظ...', uploading: 'جاري رفع الصورة...',
  saved: 'اتحفظ المنتج', updated: 'اتحفظت التعديلات', deleted: 'اتحذف المنتج', del: 'حذف', sure: 'متأكد؟', edit: 'تعديل',
  needName: 'اكتب اسم المنتج بالعربي أو الإنجليزي، والسعر.', conflict: 'البيانات اتغيرت من مكان تاني. اتحدثت دلوقتي، جرب تاني.',
  badImage: 'الصورة دي مش مدعومة.', saveErr: 'تعذر الحفظ: ',
  storeNameAr: 'اسم المتجر (عربي)', storeNameEn: 'اسم المتجر (English)', taglineAr: 'جملة تعريفية (عربي)', taglineEn: 'جملة تعريفية (English)',
  waPhone: 'رقم واتساب لاستقبال الطلبات (بالكود الدولي، مثال 201001234567)', currencyAr: 'العملة (عربي)', currencyEn: 'العملة (English)',
  saveInfo: 'حفظ البيانات', infoSaved: 'اتحفظت بيانات المتجر', loadingData: 'جاري تحميل بيانات المتجر...'
});
Object.assign(App.STR.en, {
  adminTitle: 'Admin panel', viewStore: 'View store', logout: 'Log out',
  loginTitle: 'Store owner sign in', loginIntro: 'Changes are saved straight to your GitHub repository. You need a GitHub access token once.',
  owner: 'GitHub username', repo: 'Repository name', branch: 'Branch', token: 'Access token',
  remember: 'Remember me on this device', loginBtn: 'Sign in', checking: 'Checking...',
  howToken: 'How do I create an access token?', openTokenPage: 'Open the GitHub token page',
  step1: 'Open the token page with the button below.',
  step2: 'Pick any name and an expiry. Under Repository access choose Only select repositories and pick the store repository.',
  step3: 'Under Permissions, Repository permissions, set Contents to Read and write.',
  step4: 'Click Generate token, copy it and paste it here. Never share it.',
  badToken: 'The token is wrong or has expired.', notFound: 'Repository not found, or the token has no access to it.',
  noPush: 'This token cannot write. Enable Contents: Read and write.', netErr: 'Connection problem. Try again.',
  newProduct: '+ New product', products: 'Products', addProduct: 'Add product', editProduct: 'Edit product', storeInfo: 'Store details',
  statTotal: 'Products', statAvail: 'Available', statOut: 'Sold out', statCats: 'Categories',
  deployNote: 'Every change is saved here right away and shows in the store within a minute or two.',
  searchAdmin: 'Search your products...', noProducts: 'No products yet. Click "New product" to start.',
  nameAr: 'Product name (Arabic)', nameEn: 'Product name (English)', descAr: 'Description (Arabic)', descEn: 'Description (English)',
  catAr: 'Category (Arabic)', catEn: 'Category (English)', price: 'Price', oldPrice: 'Price before discount (optional)',
  image: 'Product photo', removeImage: 'Remove photo', availLbl: 'In stock',
  save: 'Save product', cancel: 'Cancel', saving: 'Saving...', uploading: 'Uploading photo...',
  saved: 'Product saved', updated: 'Changes saved', deleted: 'Product deleted', del: 'Delete', sure: 'Sure?', edit: 'Edit',
  needName: 'Enter a product name (Arabic or English) and a price.', conflict: 'The data changed elsewhere. It has been refreshed, try again.',
  badImage: 'This image is not supported.', saveErr: 'Could not save: ',
  storeNameAr: 'Store name (Arabic)', storeNameEn: 'Store name (English)', taglineAr: 'Tagline (Arabic)', taglineEn: 'Tagline (English)',
  waPhone: 'WhatsApp number for orders (with country code, e.g. 201001234567)', currencyAr: 'Currency (Arabic)', currencyEn: 'Currency (English)',
  saveInfo: 'Save details', infoSaved: 'Store details saved', loadingData: 'Loading store data...'
});

/* Sections, discounts, stock and orders */
Object.assign(App.STR.ar, {
  sections: 'الأقسام', orders: 'تسجيل طلب', section: 'القسم', noSection: 'من غير قسم',
  discount: 'الخصم', discType: 'نوع الخصم', discNone: 'من غير خصم', discPercent: 'نسبة مئوية %', discPrice: 'سعر بعد الخصم',
  discValue: 'قيمة الخصم', discValuePct: 'النسبة %', discValuePrice: 'السعر بعد الخصم', discUntil: 'الخصم ينتهي يوم (اختياري)',
  discPreview: (a, b, n) => `هيتعرض بـ ${a} بدل ${b} (خصم ${n}%)`, discBad: 'سعر الخصم لازم يبقى أقل من السعر الأصلي.',
  stockTitle: 'الكمية', stockQty: 'الكمية في المخزن', stockHint: 'سيبها فاضية لو مش عايز تتابع الكمية. لما توصل صفر المنتج بيظهر "نفد" لوحده.',
  availLbl: 'معروض للبيع', statLow: 'قربت تخلص', statOffers: 'عليها خصم',
  fAll: 'كل المنتجات', fLow: 'قربت تخلص (5 أو أقل)', fOut: 'نفدت', fOffers: 'عليها خصم', fNoSec: 'من غير قسم', filterBy: 'فلترة',
  selectAll: 'تحديد الكل', selected: n => `محدد ${n}`, moveTo: 'نقل إلى قسم', move: 'نقل', unselect: 'إلغاء التحديد',
  moved: n => `اتنقل ${n} منتج`, stockSaved: 'اتحفظت الكمية', unlimited: 'غير محدودة', qtyLbl: 'الكمية',
  newSection: 'قسم جديد', editSection: 'تعديل قسم', sectionAr: 'اسم القسم (عربي)', sectionEn: 'اسم القسم (English)',
  sectionDisc: 'خصم على القسم كله % (اختياري)', saveSection: 'حفظ القسم', sectionSaved: 'اتحفظ القسم', sectionDeleted: 'اتحذف القسم',
  needSection: 'اكتب اسم القسم.', noSections: 'مفيش أقسام لسه. اعمل أول قسم من فوق، وبعدين انقل المنتجات ليه من تبويب المنتجات.',
  nItems: n => `${n} منتج`, up: 'لفوق', down: 'لتحت', expired: 'انتهى', untilShort: d => `لحد ${d}`,
  delSectionHint: 'منتجاته هتفضل موجودة من غير قسم.',
  recordOrder: 'خصم كمية طلب من المخزن', recordHint: 'لما يوصلك طلب على واتساب وتأكده، انسخ الرسالة كلها والصقها هنا. هنقرا المنتجات والكميات من كود الطلب اللي في آخرها ونخصمها من المخزن.',
  pasteOrder: 'رسالة الطلب', deduct: 'خصم من المخزن', noCode: 'مش لاقي كود الطلب في الرسالة. اتأكد إنك نسخت الرسالة كلها لحد آخرها.',
  unknownItem: 'منتج اتمسح', notEnough: 'الكمية مش كفاية', already: n => `الطلب ${n} اتسجل قبل كده. لو سجلته تاني الكمية هتتخصم مرتين.`,
  orderDone: n => `اتسجل الطلب ${n} واتخصمت الكميات`, recentOrders: 'آخر الطلبات المسجلة', noOrders: 'مفيش طلبات مسجلة لسه.',
  colProduct: 'المنتج', colQty: 'الكمية', colStock: 'في المخزن', colAfter: 'بعد الخصم', notTracked: 'مش متتابعة',
  orderLine: (no, n, d) => `طلب ${no} · ${n} قطعة · ${d}`
});
Object.assign(App.STR.en, {
  sections: 'Sections', orders: 'Record order', section: 'Section', noSection: 'No section',
  discount: 'Discount', discType: 'Discount type', discNone: 'No discount', discPercent: 'Percentage %', discPrice: 'Sale price',
  discValue: 'Discount value', discValuePct: 'Percent %', discValuePrice: 'Sale price', discUntil: 'Discount ends on (optional)',
  discPreview: (a, b, n) => `Shows as ${a} instead of ${b} (${n}% off)`, discBad: 'The sale price must be lower than the regular price.',
  stockTitle: 'Quantity', stockQty: 'Quantity in stock', stockHint: 'Leave empty if you don\'t track quantity. At zero the product shows "Sold out" by itself.',
  availLbl: 'Listed for sale', statLow: 'Running low', statOffers: 'On sale',
  fAll: 'All products', fLow: 'Running low (5 or less)', fOut: 'Sold out', fOffers: 'On sale', fNoSec: 'No section', filterBy: 'Filter',
  selectAll: 'Select all', selected: n => `${n} selected`, moveTo: 'Move to section', move: 'Move', unselect: 'Clear selection',
  moved: n => `Moved ${n} products`, stockSaved: 'Quantity saved', unlimited: 'Not tracked', qtyLbl: 'Qty',
  newSection: 'New section', editSection: 'Edit section', sectionAr: 'Section name (Arabic)', sectionEn: 'Section name (English)',
  sectionDisc: 'Discount on the whole section % (optional)', saveSection: 'Save section', sectionSaved: 'Section saved', sectionDeleted: 'Section deleted',
  needSection: 'Enter a section name.', noSections: 'No sections yet. Create one above, then move products into it from the Products tab.',
  nItems: n => `${n} products`, up: 'Up', down: 'Down', expired: 'Ended', untilShort: d => `until ${d}`,
  delSectionHint: 'Its products stay, without a section.',
  recordOrder: 'Take an order out of stock', recordHint: 'When a WhatsApp order arrives and you confirm it, copy the whole message and paste it here. The products and quantities are read from the order code at its end and taken out of stock.',
  pasteOrder: 'Order message', deduct: 'Take out of stock', noCode: 'No order code found. Make sure you copied the whole message to the end.',
  unknownItem: 'Deleted product', notEnough: 'Not enough stock', already: n => `Order ${n} was already recorded. Recording it again takes the stock out twice.`,
  orderDone: n => `Order ${n} recorded and stock updated`, recentOrders: 'Recently recorded orders', noOrders: 'No orders recorded yet.',
  colProduct: 'Product', colQty: 'Qty', colStock: 'In stock', colAfter: 'After', notTracked: 'Not tracked',
  orderLine: (no, n, d) => `Order ${no} · ${n} items · ${d}`
});

/* Automatic stock from orders */
Object.assign(App.STR.ar, {
  ordersTab: 'الطلبات', orderApi: 'رابط خدمة الطلبات (عشان الكمية تنقص لوحدها)', testApi: 'اختبار',
  orderApiHint: 'لو الخانة دي فاضية، الكمية مش هتنقص لوحدها وهتحتاج تسجل الطلب بإيدك من تبويب الطلبات.',
  apiOk: 'الخدمة شغالة ومتوصلة بالمستودع.', apiNoToken: 'الخدمة شغالة بس لسه مضفتش المفتاح GITHUB_TOKEN فيها.', apiBad: 'مش قادر أوصل للخدمة. اتأكد من الرابط.',
  pendingTitle: 'طلبات مستنية تأكيد', pendingHint: 'دي طلبات اتبعتت من المتجر والكمية اتخصمت منها لوحدها. لما الطلب يتسلم اضغط "تم البيع"، ولو الزبون لغى أو مكملش اضغط "إلغاء" والكمية هترجع المخزن.',
  noPending: 'مفيش طلبات مستنية.', markDone: 'تم البيع', cancelOrder: 'إلغاء ورجّع الكمية',
  doneOk: n => `الطلب ${n} اتسجل إنه اتباع`, cancelOk: n => `الطلب ${n} اتلغى والكمية رجعت`,
  stPending: 'مستني', stDone: 'اتباع', stCancelled: 'اتلغى', statPending: 'طلبات مستنية',
  recordOrder: 'طلب جه من غير ما الكمية تتخصم؟ سجله بإيدك'
});
Object.assign(App.STR.en, {
  ordersTab: 'Orders', orderApi: 'Order service link (so stock goes down by itself)', testApi: 'Test',
  orderApiHint: 'If this is empty, stock will not go down by itself and you record orders by hand in the Orders tab.',
  apiOk: 'The service works and can reach the repository.', apiNoToken: 'The service runs, but the GITHUB_TOKEN secret is not added yet.', apiBad: 'Cannot reach the service. Check the link.',
  pendingTitle: 'Orders waiting for confirmation', pendingHint: 'These orders came from the store and their quantities were already taken out of stock. When an order is delivered click "Sold". If the customer cancels or never confirms, click "Cancel" and the quantities go back to stock.',
  noPending: 'No orders waiting.', markDone: 'Sold', cancelOrder: 'Cancel and restock',
  doneOk: n => `Order ${n} marked as sold`, cancelOk: n => `Order ${n} cancelled and restocked`,
  stPending: 'Waiting', stDone: 'Sold', stCancelled: 'Cancelled', statPending: 'Waiting orders',
  recordOrder: 'Order arrived without taking stock out? Record it by hand'
});

/* Sub-sections */
Object.assign(App.STR.ar, {
  parentLbl: 'نوعه', mainSection: 'قسم رئيسي (زي رجال أو سيدات)', addSub: '+ قسم فرعي',
  nSubs: n => `${n} قسم فرعي`, delTopHint: 'أقسامه الفرعية هتبقى أقسام رئيسية، ومنتجاته هتفضل من غير قسم.'
});
Object.assign(App.STR.en, {
  parentLbl: 'Type', mainSection: 'Main section (like Men or Women)', addSub: '+ Sub-section',
  nSubs: n => `${n} sub-sections`, delTopHint: 'Its sub-sections become main sections, and its products stay without a section.'
});
