# Forms and Validation Standard

## ثبت و تخصیص وثیقه

در «وثایق» دو فرم مستقل از `AppForm`، `FormSection` و `PledgeTransaction` استفاده می‌کنند. منابع تطبیق در RAG فرم‌های `CreateCollateralNew.xaml` و `CollateralLoan.xaml`، مترجم‌های `Translator` و پیاده‌سازی `CollateralProfileManipulationImpl.insertCollateralProfile` هستند. قرارداد سرویس‌ها در Swagger زیر `/api/v1/lending/collateral/` است.

### مغایرت قابل پیگیری با بک‌اند

در بررسی ۱۴۰۵/۱۰/۰۹، سرویس `GET get-collateral-type-list-for-other-collateral-msg?page=0&size=10` از ۵۲ نوع، سفته و سهام را نیز برگرداند. در نسخهٔ RAG، تابع `CollateralTypeManipulationImpl.getCollateralTypeListForOtherCollateral` کد عددی را با `constant.toString()` مقایسه می‌کند. لطفاً نوع دو طرف مقایسه و خروجی نسخهٔ مستقر را بررسی کنید. برای فرم عمومی، انواع دارای جزئیات اختصاصی باید پیش از صفحه‌بندی حذف شوند یا قرارداد، شناسهٔ فرم موردنیاز را برای هر ردیف اعلام کند. آزمون پذیرش باید غیبت انواع تخصصی در فهرست عمومی و درستی تعداد کل را کنترل کند.

### فرم‌های تخصصی ثبت وثیقه

فهرست فعال در تاریخ ۱۴۰۵/۱۰/۰۹ شامل ۴۷ کد بود. نگاشت در `loanCollateral.ts` و تعریف فیلدها و تبدیل اطلاعات در `collateralDetails.ts` قرار دارد. فقط کلیدهای فرم جاری به هسته فرستاده می‌شوند. تغییر مشتری یا نوع، پیش‌نویس جزئیات را پاک می‌کند. مسیر ثبت انفرادی و ریالی است.

| فرم مرجع WPF | کدها | دادهٔ ثبت |
|---|---|---|
| UCEstate | ۱۶، ۱۹، ۲۱۰، ۲۲۰، ۲۳۰، ۲۴۰، ۲۵۰، ۲۷۱ | `estateDTO` با املای قراردادی `registrationPlauqeNumber` و ارزیابی کارشناسی |
| UCDepositInvestment | ۱۱، ۲۰، ۱۱۰، ۲۶۰، ۲۷۰ | `depositInvestmentDTO` شامل شماره حساب، مبلغ، تاریخ و مجوز مسدودی |
| UCBnkGuar | ۹، ۴۰ تا ۴۴، ۳۰۲، ۳۳۰، ۳۴۰، ۳۴۱ | `bnkGuarCollateralDTO` با کد بانک و شناسه نوع ضمانت‌نامه |
| UCPromissory و UCEnforceableInternalContract | ۱، ۱۸، ۱۰۰ و ۱۰، ۱۴ | سفته کاغذی و قرارداد لازم‌الاجرا |
| UCSharesBonds و UCStocksInBource | ۵ و ۶ | تعداد برگ از بازه شامل دو سر، ارزش سهام از تعداد و قیمت |
| UCBondedGoodsMachinary و UCTripartiteContractEconomyZone | ۱۷۰ و ۱۵۰ | مشخصات ماشین‌آلات یا قرارداد منطقه ویژه و `collateralExpertEvaluationDTOList` |
| UCOther | ۷، ۲۱، ۱۲۰، ۱۳۱، ۲۷۳، ۲۷۴، ۲۷۶، ۲۷۸، ۳۲۰ | مبلغ و سررسید، برای چک سریال نیز ارسال می‌شود |

در سپرده، `get-account-info-msg` مشخصات و سوابق مسدودی را با `externalRef` برمی‌گرداند. شماره حساب رشته است. `DepositInvestmentImpl.insertPartialAccountDetail` هنگام ثبت مسدودی جدید ایجاد می‌کند. تاریخ انسداد از روز کاری بانک می‌آید. مبلغ با مانده دفتری منهای جمع مسدودی سنجیده می‌شود. هیچ شناسهٔ مسدودی قبلی به ثبت منتقل نمی‌شود.

### نیازهای تکمیل قرارداد بک‌اند

- برای ۱۵ فهرست اوراق داخلی و دادهٔ `bondSheetDTO`، برای ۱۱۱ استعلام `electronicPromissoryDto`، برای ۱۱۲ پاسخ پیچک `electronicChequeRespDto` و برای ۳۰۰ سرویس جزئیات نماد و دارایی لازم است. وجود مدل در Swagger به‌تنهایی مسیر استعلام را مشخص نمی‌کند.
- برای ۲۲ (قرارداد به استناد تأمین کافی) و ۲۰۰ (سپرده نقدی وجه نقد) نوع فرم، پیام ثبت و نمونهٔ ورودی مورد تأیید لازم است. این شش کد تا تعیین قرارداد قابل ثبت نیستند.
- برای جایگزینی ورود مستقیم کدها، نگاشت کد والد یا سرویس بانک، نوع ضمانت‌نامه، عامل فروش اوراق، سری حرفی سفته و `GetValidAccountListForCollateralMsg` با فیلترهای نوع حساب و رابطه لازم است. استعلام شماره حساب، مالکیت یا مجاز بودن رابطه را اثبات نمی‌کند.
- شماره‌های عددی بزرگ‌تر از محدودهٔ صحیح امن جاوااسکریپت رد می‌شوند. برای پوشش همهٔ شماره‌های ۱۹ رقمی ضمانت‌نامه، قرارداد انتقال بدون افت دقت لازم است. نگاشت انواع و الزام‌های بیمه و ضامن باید در محیط آزمایشی هسته تأیید شوند.

- ثبت انفرادی ریالی از فهرست صفحه‌بندی‌شدهٔ انواع فعال استفاده می‌کند. در `collateralDTO` شماره خارجی مالک در `customerId`، شناسه نوع در `collateralTypeID` و کد عددی در `collateralTypeCode` قرار می‌گیرد. نسبت توثیق از هسته دریافت و نتیجه به نزدیک‌ترین ریال گرد می‌شود. شماره وثیقه و اسناد پاسخ برای کاربر نمایش داده می‌شوند.
- برای تخصیص عادی ریالی، ابتدا پرونده با کنترل وضعیت دریافت می‌شود. جدول فعلی پرونده صفحه‌های ده‌ردیفی دارد. فهرست مالک در قرارداد صفحه‌بندی ندارد. پس از انتخاب از فهرست یا ورود مستقیم شماره، جزئیات با شماره پرونده دوباره استعلام می‌شود. مبلغ تخصیص از مانده قابل توثیق بیشتر نمی‌شود. حذف از پیش‌نویس اثری بر تخصیص‌های قبلی ندارد.
- محاسبه و ثبت با دو اقدام صریح و یک نسخه از ردیف‌ها انجام می‌شوند. تغییر پرونده پیش‌نویس را پاک می‌کند. درخواست‌های POST این فرم‌ها با `authRetryPolicy: 'never'` ارسال می‌شوند. اگر نتیجه قطعی نیست، پیش از تکرار وضعیت را در هسته بررسی کنید.
- مالکیت مشترک، تخصیص گروهی، رفع تخصیص، تعدیل، ضمانت‌نامه با کارمزد و اعتبار اسنادی خارج از مسیر عادی این صفحه‌ها هستند. تست تراکنش‌ها فقط با سرویس شبیه‌سازی‌شده انجام شود. برای آزمون یکپارچهٔ واقعی از محیط آزمایشی مجاز استفاده کنید.

## نمایش تاریخ

برای ورودی تاریخ از `PersianDateField` و برای متن، جدول و مرور اطلاعات از `formatPersianDate` استفاده کنید. نمایش با تقویم شمسی و ارقام فارسی است. مدل فرم و اعتبارسنجی از روز میلادی `YYYY-MM-DD` استفاده می‌کنند. ساعت و منطقهٔ زمانی پاسخ هسته روز نمایش را تغییر نمی‌دهند. هنگام ارسال، قالب سرویس را حفظ کنید.

## انتخاب‌های درخواست مصوبه

در `/lending/approval-request` انتخاب‌های اولیهٔ درخواست جدید و جستجوی پروندهٔ موجود مستقل‌اند. تغییر حالت، انتخاب‌های قبلی را پاک می‌کند. ثبت جدید فقط در حالت درخواست جدید فعال است. جستجوی پرونده، مشاهده‌ای است و شمارهٔ پروندهٔ انتخابی به ثبت جدید منتقل نمی‌شود.

### ثبت درخواست مصوبه

در مرابحه عادی `009` و عام `008`، بخش `ApprovalGoods` مطابق `UCGoods` دو حالت فهرست کالا و سایر معاملات دارد. ردیف‌های فهرست در `goodsDTOList` و شرح و مبلغ حالت دیگر در `goodsDTO` ارسال می‌شوند. در مسیر بدون پیش‌دریافت و تخفیف، مجموع قیمت واحد ضرب در تعداد باید برابر مبلغ مصوب باشد. تغییر محصول ورودی‌های این بخش را پاک می‌کند.

[نگاشت‌های مورد نیاز از بک‌اند](LENDING_APPROVAL_LOOKUPS.md) برای تبدیل شناسه‌های دستی به فهرست و تأیید مقادیر قراردادی.

فرم `ApprovalRegistration.vue` از `AppForm`، `FormSection`، تاریخ شمسی و ورودی مبلغ کیت استفاده می‌کند. کنترل‌های انتخاب فاز اول و جدول موضوع و مدل سود از همان `LookupField` استفاده می‌کنند. تاریخ پیش‌فرض از روز کاری هسته است. تغییر مشتری مشخصات وابسته و تغییر محصول انتخاب‌های مرحله و حساب را پاک می‌کند.

- در مسیر جاری، درخواست انفرادی ریالی، اقساطی عادی و مصرف داخلی بدون پیش‌دریافت و تنفس پشتیبانی می‌شود. حساب و شماره مشتری در ثبت طبق `setGeneralFileObject` از شماره خارجی گرفته می‌شوند. جستجوی حساب و اعتبارسنجی مشتری از شناسه داخلی استفاده می‌کنند.
- مدل `UCRequestInfo` در `requestInfoDTO` و `approvalDTO`، شرایط در `loanStepsAndOptionDTO` و `installmentLoanStepsDTO` و موارد مصرف در `form281DTO` قرار می‌گیرند. شناسه‌های پارامتری بدون فهرست مستقل در قرارداد فعلی دستی هستند. تصمیم دربارهٔ منبع شناسه‌های عمومی و پشتیبانی از عقود و شرایط اختصاصی باز است.
- پیش از تأیید، محصول مجدداً خوانده می‌شود و `calculate-exp-date` و `calculate-loan-duration-day` تاریخ‌ها را می‌سازند. فقط تأیید پنجرهٔ مرور، `approval/register-approval` را صدا می‌زند. حالت موقت فعال نیست. در `RegisterApprovalAssembler.execute` فراخوانی درج پیش از بررسی پرچم موقت است.
- نتیجهٔ موفق به پرچم عملیات و شماره تسهیلات نیاز دارد. در پاسخ نامشخص، وضعیت پرونده باید پیش از ثبت مجدد بررسی شود. تست‌ها از پاسخ شبیه‌سازی‌شده استفاده می‌کنند. این فرم عملیات اعطا انجام نمی‌دهد.

- در `src/components/sections/lending/approval`، الگوی `UCRequestInfo` و `RequestAppovalCreate` به چهار کنترل با `v-model` منتقل شده است. `CustomerLookup` با اقدام کاربر استعلام `collateral/customer-name-get-by-id-msg` را با شماره خارجی مشتری می‌فرستد. شناسه داخلی برای `check-for-valid-customer` با بررسی مظنونان استفاده می‌شود. نتیجه نامعتبر یا توقف، انتخاب را مسدود می‌کند.
- `ContractFacilitySelector` شناسه عقد را با سرویس موجود محصول پیدا می‌کند. محصولات فعال قابل نمایش با `showFacility=false` دریافت می‌شوند. `CustomerAccountSelector` برای متقاضی منفرد از شناسه‌های مشتری، عقد و محصول و ارز استفاده می‌کند. کلید حساب `code` است. چون هسته ارز ورودی را در دریافت حساب‌ها نادیده می‌گیرد، پیش از پذیرش انتخاب، `collateral/get-account-info-msg` با `externalRef` فراخوانی می‌شود. در صورت غیبت یا مغایرت ارز، انتخاب تأیید نمی‌شود. تغییر ورودی، حساب را پاک می‌کند.
- `LoanFileLookup` در جستجوی پرونده و هر دو صفحه مشاهده مشترک است. انتخاب یک ردیف فقط خلاصه را نشان می‌دهد. تغییر پرونده درخواست‌های قبلی و نتیجه را پاک می‌کند.

### اعتبارسنجی و پایش مصوبه

در `ApprovalCredit.vue` مطابق فیلدهای `SAP.xaml` امتیاز اعتبارسنجی ایران و نوع شخص از گزارش مشتری گرفته می‌شوند. هنگام مرور، `general/get-credit-risk-grade` رتبه ایران را تعیین می‌کند. در `approvalDTO.sap` امتیاز و رتبه ایران جدا از امتیاز و رتبه ساپ و رتبه مؤسسات مستقل‌اند. امتیاز آزمایشی یا رتبه پیش‌فرض وجود ندارد. منبع دریافت خودکار امتیاز و نوع شخص در قرارداد فعلی مشخص نیست.

`payeshInfoDTO` حتی برای پایش غیرفعال با فهرست خالی ارسال می‌شود. در حالت فعال یک حساب از انتخاب‌گر حساب مشتری، بازه تاریخ و در صورت وجود کد درخواست در مرور و ثبت استفاده می‌شود. این مسیر برای یک حساب پیاده شده است. تطبیق حساب‌های مجاز پایش با سرویس حساب تسهیلات و سناریوی چندحسابی به تأیید هسته نیاز دارد.

### استعلام تعهدات و ضمانت‌های مشتری

دو صفحه `/lending/customer-obligations` و `/lending/customer-guarantees` از `CustomerLookup` در حالت جستجوی نام، `AppForm` و `AtlasTable` استفاده می‌کنند. با تغییر مشتری، فیلتر یا مسیر، جدول قبلی کنار گذاشته می‌شود. استعلام با دکمه کاربر و شماره خارجی مشتری، صفحه از صفر و اندازه ۱۰ انجام می‌شود. ریز اطلاعات از همان ردیف خوانده می‌شود و شماره کارت فقط با چهار رقم پایانی نمایش داده می‌شود.

مرجع WPF در `CustomerTotalInformation.xaml.cs`، متدهای `GetCustomerLoans(long,char)` و `GetCustomerGuarantees(long)` است. در Swagger، سرویس‌های `loan/get-customer-obligations` و `loan/get-guarantees-information-by-customer` پاسخ صفحه‌بندی‌شده با `content` و `page.totalElements` دارند.

- `GetCustomerObligationsAssembler.execute` مقدار `obligationType` را به `CustomerObligationType.getObligationType(Character)` می‌دهد. نوع تعهد اجباری است.
- `GetGuaranteesInformationByCustomerAssembler.execute` برای `loadType` خالی، `ObligationLifecycle.ALL` را انتخاب می‌کند. در این حالت پارامتر را حذف کنید.
- برای تبدیل ورودی‌های تک‌حرفی به فهرست، بک‌اند باید نمادهای سریال‌شده `DIRECT_OBLIGATION` و `INDIRECT_OBLIGATION` و وضعیت‌های `ACTIVE`، `INACTIVE`، `SETTLED` و `ALL` را در Swagger مستند کند. نام گزینه در هسته برای تعیین مقدار ارسالی کافی نیست.

### مشاهده مصوبه و پرونده

در `/lending/approval-view` مطابق `RequestApprovalView.FillRequsetApproval` اطلاعات جاری با اقدام صریح کاربر از `approval/get-approval-info` دریافت می‌شود. این پیام در Swagger تراکنشی است و فراخوانی خودکار ندارد. شماره پرونده و `byHistoryFlag=false` ارسال می‌شوند. اطلاعات درخواست، مصوبه، رتبه، پایش، شرایط، کالا، موارد مصرف و پیش‌بینی‌ها بر حسب داده نمایش داده می‌شوند.

در `/lending/loan-file` مطابق `LoadLoanFileInfoAssembler.execute` و `LoanServiceImpl.loadGeneralFileByReferenceNumber`، شماره تسهیلات در `referenceNumber` با `requestFlag=false` و `isLC=false` ارسال می‌شود. درخواست سرفصل‌ها مستقل و با `loanfile/get-ledger-info-for-loan` است. فهرست‌های داخل پاسخ جزئیات پارامتر صفحه ندارند. جستجوی پرونده ده‌ردیفی سمت سرور است. هیچ‌کدام از صفحات مشاهده امکان ثبت یا ویرایش ندارند.

## تسهیلات و تطبیق با فرم‌های قدیمی

مبنای بررسی، گراف `core-ui` در شاخهٔ develop با شناسهٔ `b79461ae-4c64-4254-8e59-3db2517d3128`، گراف `core-banking` با شناسهٔ `69067641-ebd4-4485-aa10-d28573789242` و قرارداد Lending OpenAPI v1 است. متن کامل کد سی‌شارپ در این نسخه از دانشنامه موجود نبود. فهرست زیر رفتار قابل ردیابی و فاصله‌های باقی‌مانده را مشخص می‌کند.

| فرم و رویداد WPF | رفتار وب |
|---|---|
| `Forms/Facility/FacilitiesOld.xaml` و `btnSubmit_Click` | چهار بخش اطلاعات پایه، سقف‌ها، پارامترها و حساب‌های خاص در `FacilityForm.vue`. پس از اعتبارسنجی، `facilityDTO` به `register-facility` ارسال می‌شود. کد محصول را پاسخ می‌دهد. |
| `FacilitiesEdit.xaml` و `btnShow_Click` | جست‌وجو در جدول اطلس، دریافت جزئیات با کد و قفل شدن عقد، حساب محصول، مشخصات نسخه، تقسیط و کارت‌ها. ویرایش از جزئیات کامل آغاز می‌شود. `btnSubmit_Click` متناظر با `edit-facility` است. دکمهٔ تستی مخفی در وب ارائه نشده است. |
| `FacilitiesView.xaml` و `ShowFacilities` | دریافت جزئیات با کد و نمایش فقط‌خواندنی، بدون عملیات ذخیره. |
| `Forms/Operation/FacilityBasicInfo.xaml` و `LoadInitialData` | مدیریت مطالبات. عقد ثابت و فهرست محصولات آن، سال شمسی تاریخ کاری هسته. در Java متد `FactoringFacilityBasicInfoRelationService.getContractCode` به FACTORING اشاره دارد. در دانشنامهٔ develop کد این عقد ۲۰۰ و کد عقد ثابت ۱۵۰ است. عنوان از فهرست سرویس می‌آید. |
| `ccrFacility_SelectedValueChanged` و `Save` | انتخاب محصول، فراخوانی یک‌بارهٔ `get-facility-basic-info-by-facility-code` و سپس ثبت برای پاسخ ۲۰۰ حاوی فقط `currentBusinessDate` معتبر، شیء خالی یا DTO صریحاً تهی یا ویرایش با شناسهٔ رکورد موجود. خطا یا پاسخ نامشخص مجوز ثبت نیست. قرارداد این فراخوانی با وجود نام دریافت، TRANSACTION است. |

در فرم محصول، دکمهٔ «افزودن وثیقه» در بالای بخش تعیین نسبت‌های وثیقه قرار دارد. ردیف جدید ابتدای فهرست درج می‌شود. آخرین ردیف افزوده‌شده با برچسب «وثیقه جدید» و راهنمای ورود اطلاعات مشخص می‌شود و تمرکز به «نوع وثیقه» در همان ردیف می‌رود. کلید پایدار هر ردیف وضعیت ورودی و اعتبارسنجی آن را حفظ می‌کند و وارد دادهٔ ارسالی نمی‌شود.

سقف سالانه، سال، مدت ممنوعیت کارفرما و هر چهار درصد الزامی هستند. دو سقف کارفرما تا دو رقم و دو کارمزد تا چهار رقم اعشار، بین صفر و صد مجازند. نرخ‌های سود و کارمزد محصول حداکثر ۹۹٫۹۹ هستند. تاریخ ورودی شمسی با خروجی روز میلادی و قالب تاریخ هسته ارسال می‌شود. مبلغ بزرگ‌تر از دقت صحیح جاوااسکریپت قابل ثبت نیست.

### موارد باز

کنترل توکار `UCFactoringContractFacility.xaml` مشتریان هدف، مدت تأمین کالا و خدمات و سهم هر یک را دارد. وب بر مبنای کد FACTORING این کنترل را نشان می‌دهد. قواعد ایستای درصد صفر تا صد با دو رقم اعشار و استثنای اعتبارسنجی مدت عمومی از `FacilityDurationValidator` استخراج شده‌اند. شرط دقیق نمایش در کد پشت فرم و فهرست کامل مشتریان هدف هنوز قابل تأیید نیست.

- جدول محصول با `AtlasTable` و فرم‌های ایجاد، ویرایش، نمایش و فیلتر کار می‌کند. درخواست `lookup-facility` با `page` از صفر و `size=10` و آرگومان‌های جست‌وجو در بدنه ارسال می‌شود. برای گزینه‌های عقد از `get-contracts-and-facilities-list-msg` استفاده می‌شود. برای یافتن شناسهٔ عقد، وقتی پاسخ خلاصه شناسه ندارد از جزئیات یک محصول فعال همان عقد استفاده می‌شود. عقد بدون محصول فعال نیاز به سرویس مستقل دارد.
- در ایجاد محصول، فیلدهای الزامی `register-facility` شامل مبنای جریمه، حداقل و حداکثر نرخ‌ها، حداقل پیش‌دریافت، سهم سود بانک، کارمزد و ضریب تخفیف کنترل می‌شوند. برای محصول ریالی غیرمنابعی، حدود مثبت و مرتب، مدل و روش محاسبه سود لازم‌اند. در مرابحه تقسیط فعال است.
- `fillProfile` از `vouchermanagement/get-financial-profile-list` و انتخاب وثیقه از `collateral/get-all-active-collateral-type-list-for-lending-msg` با جدول ده‌ردیفی سروری استفاده می‌کنند. سرویس معادل `ShowLedgerSelector` و نگاشت والدهای پارامتر در سند تسهیلات مشخص نشده‌اند. برای موارد فاقد فهرست مستقل محصول، گزینه‌های نمونهٔ فعال جامعیت فهرست مجاز را تضمین نمی‌کنند.
- شرط‌های دقیق `CheckCountract`، `visibilityInstallment`، `visibilityPartnership`، `wage`، `settlment`، `enablediscountReduction` و قواعد شعب و کنترل تأمین مالی در گراف کامل نیستند. قواعد پویا، ترتیب تسهیم، فرم‌های فرعی و همهٔ اعتبارسنجی‌های زمان خروج از فیلد هنوز تطبیق کامل ندارند. برای تطبیق نهایی، فایل‌های XAML و کد پشت آن‌ها و قرارداد منابع مرجع لازم است.
- تأیید ذخیره به پاسخ موفق معنادار نیاز دارد. قبل از استفادهٔ عملیاتی، سناریوهای هر عقد و ذخیره را در محیط تست مجاز با کاربر و شعبهٔ آزمایشی بررسی کنید.

Application forms use UI Kit **`AppForm` and `FormSection`**, with Vuetify's native `rules` and `error-messages` and the helpers in `src/forms`. Each section contains the underlying Vuetify form; there is no second validation library.

## What you get automatically

| Concern | Provided by |
| --- | --- |
| Error outline, tinted field and message | Vuetify error state and theme `error` colour (`src/scss/components/_VField.scss`); the field styling also applies inside teleported dialogs |
| `aria-invalid` / `aria-describedby` on the input | Vuetify |
| RTL layout | `v-locale-provider` in the layout |
| Timing: validate fields only on submit; errors remain until the next submit | `VForm` default `validateOn: 'submit lazy'` (`src/plugins/vuetify.ts`) |
| Persian messages from one place | `src/forms/messages.ts` |
| Focus moves to the first invalid field on submit | `useFormValidation` |
| Backend 400/422 errors shown on the right field | `useFormValidation` + `extractServerValidationErrors` |

## Writing a form

```vue
<script setup lang="ts">
import { reactive } from 'vue';
import { AppForm, FormSection } from '@amirjalili1374/ui-kit';
import { rules, useFormValidation } from '@/forms';
// saveExample is the feature service function, backed by the application's Axios instance.

const model = reactive({ title: '', nationalCode: '', amount: null as number | null });
const { formRef, submit, isSubmitting, errorsFor, clearServerError, formErrors } = useFormValidation();

async function onSubmit() {
  const result = await submit(() => saveExample(model));
  if (result.ok) {
    // success feedback / navigation
  }
}
</script>

<template>
  <AppForm ref="formRef" @submit="onSubmit">
    <FormSection id="details" title="اطلاعات">
    <v-alert v-if="formErrors.length" type="error" variant="tonal" class="mb-4">
      <div v-for="message in formErrors" :key="message">{{ message }}</div>
    </v-alert>

    <v-text-field
      v-model="model.title"
      label="عنوان"
      :rules="[rules.required(), rules.maxLength(100)]"
      :error-messages="errorsFor('title')"
      @update:model-value="clearServerError('title')"
    />

    <v-text-field
      v-model="model.nationalCode"
      label="کد ملی"
      inputmode="numeric"
      :rules="[rules.required(), rules.nationalCode()]"
      :error-messages="errorsFor('nationalCode')"
      @update:model-value="clearServerError('nationalCode')"
    />

    </FormSection>
    <template #actions="{ submit: submitForm }">
      <v-btn color="primary" :loading="isSubmitting" @click="submitForm">ثبت</v-btn>
    </template>
  </AppForm>
</template>
```

Rules for every form:

1. **One explicit component per field.** Do not generate fields from config arrays with `v-for` to save lines; explicit markup is easier to review, style and make accessible.
2. **Rules come from `rules.*`.** Never inline message strings. Need a new message? Add a key to `src/forms/messages.ts` and use `rules.pattern(regex, 'thatKey')` or a new rule in `rules.ts` with a test.
3. **`required()` is the only rule that rejects empty values.** Every other rule passes for empty input, so optional fields simply omit `required()`.
4. **Bind backend errors** with `:error-messages="errorsFor('<field>')"` and clear them on edit with `@update:model-value="clearServerError('<field>')"`. The field name must match the backend's field identifier.
5. **Submit through `submit()`**, never by calling the API directly from the button. It validates, prevents double submits, maps 400/422 responses and re-throws any other error unchanged for normal error handling.
6. Submit through `AppForm`'s `submit` event or its actions slot; each `FormSection` handles Enter.
7. Do not change `validateOn` per field unless there is a documented reason (e.g. an async uniqueness check).

## Available rules

`required()`, `minLength(n)`, `maxLength(n)`, `length(n)`, `digits()`, `numeric()`, `min(n)`, `max(n)`, `email()`, `pattern(regex, messageKey?)`, `nationalCode('Real' | 'Legal')`.

Persian (۰-۹) and Arabic-Indic (٠-٩) digits are accepted wherever digits are expected. Thousands separators are accepted by `numeric`, `min` and `max`.

## Custom and UI Kit inputs

| Input | How it participates |
| --- | --- |
| Vuetify inputs (`v-text-field`, `v-select`, `v-autocomplete`, `v-textarea`, `v-checkbox`, …) | Natively: pass `rules` / `error-messages`. |
| UI Kit `MoneyInput` | `rules` receives formatted display text for compatibility; use `numeric-rules` for numeric values and `error-messages` for server errors. |
| UI Kit `VPriceTextField` | Root element is a `v-text-field`; `rules` and `error-messages` pass through. |
| UI Kit `ShamsiDatePicker` | `rules` / `errorMessages` props (UI Kit 1.11.0); rules receive the ISO model value. |
| Any other custom control | Wrap it in `<v-input :model-value="value" :rules="[…]" :error-messages="…">`; `v-input` registers with the form and renders messages. For non-Vuetify markup, UI Kit `UiField` provides label/`aria-describedby` wiring. |

## Adaptive Form layouts (UI Kit AppForm/FormSection)

In the theme settings, open the Style tab («سبک»), choose a form layout and apply the settings.

Use UI Kit `AppForm` with one `FormSection` per section, including single-section forms. The Theme Customizer
(«چیدمان فرم‌ها») switches between continuous, accordion, tabs and steps; values and validation state are
kept across switches. Fields remain explicit Vue templates with field-level rules (no schema-driven
rendering). The DEV-only reference is `/dev/adaptive-form` (`src/components/sections/showcase/AdaptiveFormShowcase.vue`),
which shows conditional and dependent fields, money and date inputs, reset and submit without a backend call.
Reset clears the model, submission and validation. In stepper mode the showcase also calls `AppForm.goTo` to return to the customer section. Other layouts keep their current section.
In that example `MoneyInput` uses a small typed bridge for `null` because its declared prop type is
`number | undefined` under this project's strict template checking.
`useFormValidation` accepts both the boolean result of `AppForm.validate()` and Vuetify's validation result;
the adaptive form reveals and focuses its first invalid field. For a table-owned dialog, an independent custom form can emit its validated payload through the table `form-submit` event. Pass normal data and error props via `formProps`; the page owns persistence and closes the dialog after success in this parent-owned mode.
The estimated installment appears after entering an amount, term and valid annual rate. An explicit
zero rate uses straight-line repayment.

## Submission lifetime

Each useFormValidation instance acquires its own lock before validation starts. A concurrent submit returns
the busy result without validating or invoking the handler. Invalid inputs, thrown validators, rejected
requests and successful submissions all release the lock. Return the persistence promise from the handler
so the lock covers the full operation. A Vue event does not await its parent listener. For independent
table forms, keep the page's saving guard and pass formSubmitting while persistence is pending.

## Backend validation errors

`extractServerValidationErrors` (`src/forms/serverErrors.ts`) recognises the common payload shapes (`fieldErrors`, `errors`, `violations`, field maps, `message`/`detail`/`title`). The backend contract is not formally specified yet; when it is, adjust that single function. Forms do not change.

Pass the input names via `useFormValidation({ knownFields: ['name', 'code'] })` and render both
field messages and formErrors. Without knownFields the existing unrestricted mapping is retained.
For a page-owned request use `resolveServerValidationErrors(details, knownFields)`. The optional third
argument maps DTO paths before filtering. The shared extractor checks message length and control
characters with readResponseMessage. Recognized fields retain their messages. An unknown key, even
alongside a known key, also produces a form summary using the accepted backend message or the Persian
serverRejected fallback. Do not render unknown field names as labels.

## Testing

`src/forms/useFormValidation.spec.ts` shows how to mount a real `v-form` with `v-text-field`s in Vitest and assert error state (`.v-input--error`), messages, focus and backend mapping. New rules need a case in `src/forms/rules.spec.ts`.

## Table-managed submissions

Use tableSubmit(write, visibleFieldNames, failureMessage) from @/forms as submitHandler. The async write receives unknown input, validates the service DTO and resolves true only on confirmed success. A rejected request is normalized with the existing error layer. Cancellation is silent. Unknown validation fields produce a summary alongside any recognized field errors.

The custom form accepts modelValue, loading, fieldErrors and formError and emits update:modelValue and submit. Keep AppForm validation in the form. Do not add a second useFormValidation submit lock, formOwnsSubmit, a second POST listener or a manual GET. See CollateralGroupForm and useCollateralTable.

The write function can also accept a second argument with action and the captured edit key. Use the key from the context for edit identity, including numeric zero. A direct invocation without a context defaults to create.

## Immutable model fields

Use useFormFields with defineModel when a form edits several properties of one object. Register each field once in setup. The setter replaces the model, preserves sibling fields including IDs, and clears only that input's displayed server error. A new fieldErrors object from the parent replaces the error map. The original model and error map remain unchanged. The second argument is optional.

~~~ts
import { useFormFields } from '@/forms'
import type { ServerFieldErrors } from '@/forms'

const props = defineProps<{ fieldErrors: ServerFieldErrors }>()
const model = defineModel<{ title?: string }>({ required: true })
const { field, errors } = useFormFields(model, () => props.fieldErrors)
const title = field('title')
~~~

~~~vue
<v-text-field v-model="title" :error-messages="errors.title" />
~~~

Validation and normalization stay in the form. See CollateralGroupForm for Persian digits and ExampleEditor for an editor without server errors. Use a single replacement when changing several properties programmatically in one event.

### خطای فیلد در فرم اختصاصی جدول

در فرم اختصاصی مانند ExampleEditor.vue، ورودی اختیاری fieldErrors را در defineProps تعریف کنید و منبع آن را به useFormFields بدهید. برای عنوان، خطای همان فیلد اولویت دارد و در نبود آن formError نمایش داده می‌شود. در فرم وثیقه خطای عمومی مستقل از دو فیلد است. تغییر ورودی فقط خطای همان فیلد را از نسخهٔ محلی پاک می‌کند. در مرورگر، پیام در حال خروج Vuetify ممکن است تا پایان انیمیشن هنوز در DOM باشد. پایان انیمیشن و باقی ماندن خطای فیلد دوم را بررسی کنید. تست‌ها در CollateralGroupForm.spec.ts و TableExamples.spec.ts ورودی واقعی و پاسخ جدید سرور را پوشش می‌دهند.

### انتخاب و جست‌وجو

مدل LookupField یک ردیف یا null است. نوع ردیف را روی مدل والد تعریف کنید تا رویدادهای change و update:modelValue همان نوع را داشته باشند. دادهٔ انتخابی جدول باید با مدل سرویس صفحه سازگار باشد. این تایپ جای اعتبارسنجی پاسخ سرویس را نمی‌گیرد. انصراف و تغییر آدرس، انتخاب موقت را کنار می‌گذارند. پاک کردن فیلد مقدار null می‌فرستد و شناسهٔ صفر یک انتخاب معتبر است.

در useCriteriaBuilder ورودی‌های پویای فیلتر از نوع unknown هستند. برای تبدیل مقادیر اختصاصی ابتدا نوع را بررسی کنید. عملگرهای in و notIn آرایه را با ویرگول ترکیب می‌کنند. مقدار صفر و false در فیلتر باقی می‌مانند. ساخت بازهٔ تاریخ از handleDateRangeFields استفاده می‌کند و بازه‌های یک‌طرفه با زمان صفر را نیز می‌پذیرد.

## فرم‌های AtlasTable

برای هر فرم اختصاصی یک AppForm و برای هر بخش یک FormSection بسازید. فرم دیگری دور آن‌ها قرار ندهید. عنوان بخش تکی در دیالوگ به‌صورت بصری پنهان می‌شود و برای صفحه‌خوان باقی می‌ماند. فرم چندبخشی همچنان از تنظیمات پیوسته، آکاردئونی، تب و مرحله‌ای پیروی می‌کند.

- در ایجاد و ویرایش، بعد از اعتبارسنجی submit را ارسال کنید. برای ثبت پیش‌فرض مدل را هم به‌روز نگه دارید. در حالت submitHandler همان دادهٔ ارسالی فرم به سرویس می‌رسد.
- در فرم فیلتر اختصاصی بعد از اعتبارسنجی، apply را با معیارهای جست‌وجو بفرستید. پاک‌سازی با دکمهٔ مستقل انجام می‌شود. بستن دیالوگ نتیجهٔ جست‌وجوی خودکار قبلی را برنمی‌گرداند.
- فرم مشاهده داده را از modelValue می‌خواند. اشیای تو‌در‌تو را تغییر ندهید.
- در فرم دکمه‌های انصراف و ثبت در بخش عملیات AppForm کنار هم قرار می‌گیرند. دکمهٔ تکراری نسازید. نمونه‌های مرجع CollateralGroupForm.vue و ExampleEditor.vue هستند.

### چیدمان دکمه‌های فرم

در UI Kit 1.14.0، خود AppForm دکمه‌های پایین فرم را در هر چهار حالت وسط‌چین می‌کند. در حالت مرحله‌ای نشانگر مرحله و دکمه‌های قبلی و بعدی هم در همین گروه قرار می‌گیرند. در صفحات باریک هر ردیف جداگانه وسط‌چین می‌شود. در وثیقه و نمونهٔ اطلس نیازی به کلاس اختصاصی نیست.

در اسلات actions دکمه‌ها را مستقیم قرار دهید. اگر از UiFormActions داخل اسلات استفاده می‌کنید، align="center" بدهید. تنظیمات مستقل UiFormActions بیرون از AppForm تغییر نکرده است. تا زمان ارتقای وابستگی، بیلد مبتنی بر نسخهٔ قفل‌شده ظاهر همان نسخه را دارد.

### ظاهر حالت‌های فرم تطبیقی

در UI Kit، فرم پیوسته بخش‌ها را در قاب‌های جدا نشان می‌دهد. در آکاردئون، رنگ سربرگ و جهت فلش وضعیت باز و بسته را مشخص می‌کنند. در حالت زبانه‌ای زیر زبانهٔ انتخاب‌شده خط می‌آید. در فرم مرحله‌ای دور مرحلهٔ جاری حلقه می‌بینید و مراحل قبلی علامت تیک دارند. تیک فقط نشان‌دهندهٔ پیشروی در فرم است. شمارندهٔ قرمز نشانهٔ خطاهای اعتبارسنجی است.

برای بررسی به /components و نمونهٔ «جدول اطلس | چهار فرم مستقل» بروید. در /dev/adaptive-form نیز می‌توانید فرم چندبخشی را با تنظیمات پوسته امتحان کنید. نیازی به بازنویسی استایل‌ها در صفحات نیست. فرم تک‌بخشی وثیقه عنوان و قاب تکراری ندارد.

## ابزارهای مشترک فرم

در صفحات از `@/forms` استفاده کنید. توابع required، min، max و digits جداگانه قابل وارد کردن هستند. برای کد موجود شیء rules همچنان کار می‌کند. قانون کد ملی از کلاس عمومی کیت استفاده می‌کند و متن خطا در برنامه می‌ماند.

useFormFields با تغییر هر فیلد یک مدل جدید می‌سازد، شناسه و مقادیر فیلدهای دیگر را حفظ می‌کند و فقط خطای فیلد ویرایش‌شده را پاک می‌کند. routeFieldErrors فیلدهای مجاز را جدا می‌کند. برنامه پاسخ سرویس، پیام کلی و لغو درخواست را به قرارداد TableSubmitResult تبدیل می‌کند. فهرست کلیدهای مجاز را به tableSubmit بدهید تا مسیرهای فنی در رابط نمایش داده نشوند.

در فرم صفحه، useFormFields را از @/forms بگیرید. پیاده‌سازی مستقیماً از ورودی form-tools کیت می‌آید. متن خطا و نگاشت قرارداد سرویس در فرانت باقی می‌ماند.

### بررسی ظاهری فرم‌های تطبیقی

- در `/dev/adaptive-form` حالت‌های پیوسته، آکاردئونی، زبانه‌ای و مرحله‌ای را در روز و شب بررسی کنید. فرم خالی را ثبت کنید یا دکمهٔ بعدی را بزنید. متن خطا، تعداد خطاهای بخش، عنوان بخش و نشان مرحله باید خوانا بمانند.
- در `/components` الگوی «جدول اطلس» را انتخاب کنید. چیدمان محلی نمونه برای ایجاد، فیلتر، ویرایش و مشاهده مستقل از تنظیم کلی برنامه است. در حالت مشاهده دکمهٔ ثبت نباید ظاهر شود.
- پنجرهٔ Vuetify بیرون از ریشهٔ برنامه رندر می‌شود. در `src/layouts/full/_surfaces.scss` رنگ متن پنجره از تم همان پنجره گرفته می‌شود. برای حفظ این رفتار رنگ ثابت روی دکمه‌ها و پیام‌های فرم نگذارید.
