
(() => {
  'use strict';
  const app = document.getElementById('app');
  if (!app) return;

  const arToEn = new Map(Object.entries({
    'مباراة':'Duel','ابدأ المبارزة':'Start duel','محرر المجموعات':'Deck editor','أنشئ وعدّل مجموعاتك':'Create and edit your decks',
    'حول اللعبة':'About','عن MTG ENDLESS':'About MTG ENDLESS','اصنع مجموعتك، اختر خصمك، وادخل إلى ساحة المبارزة.':'Build your deck, choose your opponent, and enter the duel arena.',
    'إعداد المبارزة':'Duel setup','اختر مجموعتك أولاً، ثم حدد خصمك ونقاط الحياة.':'Choose your deck, then select an opponent and starting life.',
    'إدارة المجموعات':'Manage decks','أنت':'You','مجموعتك الحالية':'Your current deck','خصم':'Opponent','اختر شخصية':'Choose a character','عشوائي':'Random',
    'مبارز 01':'Duelist 01','مجموعة الخصم':'Opponent deck','نقاط الحياة':'Life points','مجموعاتك وقوالب الشخصيات في مكان واحد.':'Your decks and character templates in one place.',
    'إنشاء مجموعة جديدة':'Create new deck','تحديد الكل':'Select all','إلغاء التحديد':'Clear selection','حذف المحدد':'Delete selected','حذف المجموعات المحددة':'Delete selected decks','تم حذف المجموعات المحددة.':'Selected decks deleted.','تحديد الكل':'Select all','إلغاء التحديد':'Clear selection','حذف المحدد':'Delete selected','حذف المجموعات المحددة':'Delete selected decks','تم حذف المجموعات المحددة.':'Selected decks deleted','مجموعاتك':'Your decks','مجموعات محفوظة محلياً وقابلة للتصدير':'Saved locally and ready to export',
    'مجموعات الشخصيات':'Character decks','41 قالب شخصية يمكنك تخصيصه وإضافة البطاقات إليه':'41 character templates you can customize and add cards to.',
    'مجموعتك':'Your deck','تصدير':'Export','إفراغ المجموعة':'Empty deck','حذف المجموعة':'Delete deck','الإضافة إلى':'Add to',
    'الرئيسية':'Main deck','الإضافية':'Extra deck','الجانبية':'Side deck','قائمة البطاقات الكاملة':'Full card list',
    'المجموعة الرئيسية':'Main deck','المجموعة الإضافية':'Extra deck','المجموعة الجانبية':'Side deck',
    'اختر البطاقات لإضافتها إلى مجموعتك.':'Choose cards to add to your deck.','الفلاتر':'Filters','مسح':'Clear','الكل':'All','وحوش':'Monsters','سحر':'Spells','فخ':'Traps',
    'الخاصية':'Attribute','أي خاصية':'Any attribute','المستوى':'Level','أي مستوى':'Any level','النوع':'Type','أي نوع':'Any type',
    'كل المجموعات':'All archetypes','الترتيب':'Sort','الاسم':'Name','الهجوم':'ATK','الدفاع':'DEF','جارٍ تحميل قاعدة البطاقات...':'Loading card database…',
    'قاعدة البطاقات':'Card database','اسحب إلى الأسفل لعرض المزيد من البطاقات.':'Scroll to browse more cards.',
    '0 بطاقة محددة':'0 cards selected','يتم حفظ الاختيارات داخل المجموعة الحالية.':'Selections are saved to the current deck.','حفظ الاختيارات':'Save selection',
    'مكتبة مجموعات الشخصيات':'Character deck library','اختر مجموعة شخصية للمبارزة أو أدر مجموعاتك المعدلة.':'Choose a character deck for a duel or manage your custom decks.',
    'مجموعة شخصية جديدة +':'New character deck +','الشخصيات':'Characters','مجموعاتي المعدلة':'My custom decks','حفظ المجموعات':'Save decks','استيراد':'Import',
    'الدور 01':'Turn 01','المرحلة الرئيسية الأولى':'Main Phase 1','الخصم':'Opponent','مجموعة':'Deck','إضافية':'Extra deck','منفي':'Banished','مقبرة':'Graveyard','ميداني':'Field','التالي':'Next','يدك':'Your hand','أنت · نقاط الحياة':'You · Life points',
    'الإعدادات':'Settings','تفضيلات واجهة MTG ENDLESS.':'MTG ENDLESS preferences.','اللغة':'Language','لغة الواجهة':'Interface language','العربية':'Arabic',
    'المظهر':'Appearance','اختر الوضع الداكن أو AMOLED الأسود':'Choose Dark or pure-black AMOLED.','داكن':'Dark',
    'المؤثرات المرئية':'Visual effects','تشغيل التأثيرات داخل الحلبة':'Enable effects inside the arena','الهولوغرام':'Hologram','طبقة الإضاءة واللمعان في الحلبة':'Arena lighting and hologram glow',
    'جودة الرسومات':'Graphics quality','دقة رسم الحلبة واستهلاك موارد الجهاز':'Arena rendering quality and device performance',
    'عالية':'High','متوسطة':'Medium','منخفضة':'Low','ذكاء البوت':'Bot intelligence','مستوى الصعوبة المفضل':'Preferred difficulty','سهل':'Easy','صعب':'Hard','خبير':'Expert',
    'زاوية الكاميرا':'Camera angle','منظور الساحة من الأعلى':'Arena view angle','اتجاه الشاشة':'Screen orientation','أفقي افتراضياً مع خيار العمودي':'Landscape by default, with portrait option',
    'أفقي (الافتراضي)':'Landscape (default)','عمودي':'Portrait','حسب اتجاه الجهاز':'Auto',
    'الصوت والموسيقى':'Audio & music','المؤثرات الصوتية':'Sound effects','أصوات التفاعل والتنبيهات':'Interaction and notification sounds',
    'موسيقى الخلفية':'Background music','تشغيل الموسيقى أو إيقافها':'Play or pause background music','إيقاف الموسيقى':'Pause music','تشغيل الموسيقى':'Play music','مستوى الموسيقى':'Music volume',
    'إجراءات البطاقة':'Card actions','اختر الإجراء المطلوب':'Choose an action','معاينة واجهة فقط — الإجراء لا يرسل استجابة إلى محرك اللعبة.':'Interface preview only — this action does not send a response to the game engine.',
    'اسم البطاقة':'Card name','نوع البطاقة':'Card type','شرح البطاقة.':'Card description.','نقاطك':'Your LP','القائمة':'Menu',
    'إعدادات المبارزة':'Duel settings','استئناف المباراة':'Resume duel','المؤثرات':'Effects','الخروج من المباراة':'Exit duel',
    'هل تود الخروج من المباراة؟':'Do you want to leave the duel?','يمكنك متابعة المباراة أو إنهاؤها والعودة إلى اللوبي.':'You can resume the duel or end it and return to the lobby.',
    'متابعة المباراة':'Resume duel','متوسط':'Normal','إنهاء المباراة':'End duel','العودة للرئيسية':'Return home',
    'إعدادات اللعبة':'Game settings','إدارة مجموعاتك':'Manage your decks','إلغاء':'Cancel','تأكيد':'Confirm','حفظ':'Save','إغلاق':'Close','رجوع':'Back','تفضيلات اللعبة':'Game preferences','مصدر بيانات تجريبي قديم - Yu-Gi-Oh':'Legacy sample data source - Yu-Gi-Oh','تأكيد الحذف':'Confirm deletion','إضافة بطاقة':'Add card','إزالة بطاقة':'Remove card','لا توجد بطاقات':'No cards','مجموعة جديدة':'New deck','تعديل الاسم':'Rename deck','تعديل المجموعة':'Edit deck',
    'MTG ENDLESS نموذج واجهة أفقية للمبارزة وإدارة المجموعات. يعرض قاعدة بطاقات Yu‑Gi‑Oh عامة عند توفر الاتصال، ويدعم حفظ مجموعاتك واستيرادها وتصديرها محلياً. قواعد المبارزة الفعلية والاتصال والذكاء الاصطناعي ليست جزءاً من هذا النموذج المستقل.':'MTG ENDLESS is a horizontal duel and deck-management interface prototype. It displays a general Yu-Gi-Oh card database when connectivity is available and supports local deck saving, importing, and exporting. Full duel rules, networking, and AI are not part of this standalone prototype.',
    'مجموعة محفوظة':'Saved deck','لا توجد مجموعات':'No decks','لا توجد مجموعات شخصية معدلة بعد.':'No customized character decks yet.',
    'بحث':'Search','ابحث عن مجموعة أو شخصية...':'Search decks or characters…','ابحث باسم البطاقة':'Search by card name','اختر مجموعة':'Choose a deck',
    'لم يتم العثور على بطاقات.':'No cards found.','لا توجد بطاقات مطابقة.':'No matching cards.','انتهت النتائج.':'End of results.',
    'تم الاختيار':'Selected','تم الحفظ':'Saved','تم إلغاء الاختيار':'Selection cleared',
    'المؤثرات الصوتية':'Sound effects','المؤثرات المرئية':'Visual effects','تشغيل':'On','إيقاف':'Off'
  }));

  Object.entries({
    'آلة':'Machine','أضف بطاقات إلى المجموعة الرئيسية من قائمة البطاقات الكاملة.':'Add cards to the Main Deck from the full card list.',
    'إرسال إلى المقبرة':'Send to Graveyard','إزالة بطاقة':'Remove card','إضافة بطاقة':'Add card','إفراغ الكل':'Clear all','إنهاء':'Finish',
    'اسم المجموعة لا يمكن أن يكون فارغاً.':'The deck name cannot be empty.','اختر الإجراء من قائمة البطاقة أولاً.':'Choose an action from the card menu first.',
    'اختر بطاقة من يدك أولاً.':'Choose a card from your hand first.','اختر منطقة الوحوش لهذه البطاقة.':'Choose a Monster Zone for this card.',
    'اختر…':'Choose…','اختيار الهدف وتنفيذ الضرر يحتاج إلى محرك المبارزة الحقيقي.':'Target selection and damage resolution require the actual duel engine.',
    'اختيار خصم عشوائي':'Choose a random opponent','اختيار نقاط الحياة الابتدائية':'Choose starting life points',
    'استخدمت الاستدعاء/الوضع العادي في هذا الدور.':'You have already used your Normal Summon/Set this turn.',
    'استدعاء بالتضحية':'Tribute Summon','استدعاء خاص':'Special Summon','استدعاء خاص · دفاع مكشوف':'Special Summon · Face-up Defense',
    'استدعاء خاص · هجوم مكشوف':'Special Summon · Face-up Attack','استدعاء عادي · هجوم':'Normal Summon · Attack',
    'استدعاء قلب · هجوم':'Flip Summon · Attack','استعداد':'Standby','استيراد YDK':'Import YDK','استيراد مجموعة YDK':'Import YDK deck',
    'اسحب للأسفل لعرض المزيد.':'Scroll down to see more.','ابحث باسم البطاقة':'Search by card name','ابحث باسم البطاقة أو نص التأثير...':'Search by card name or effect text…',
    'اكتب اسم المجموعة':'Enter deck name','اكتب اسماً للمجموعة.':'Enter a name for the deck.','اكتملت المجموعة الإضافية: 15 بطاقة.':'Extra Deck is full: 15 cards.',
    'اكتملت المجموعة الجانبية: 15 بطاقة.':'Side Deck is full: 15 cards.','اكتملت المجموعة الرئيسية: 60 بطاقة.':'Main Deck is full: 60 cards.',
    'التالي بعد':'Next phase','الدفاع':'Defense','الاسم':'Name','السحر الميداني':'Field Spell','السحر الميداني لك':'Your Field Spell','السحر الميداني للخصم':"Opponent's Field Spell",
    'الفخاخ لا تُفعّل مباشرة من اليد في القواعد العادية؛ ضعها أولاً.':'Traps cannot normally be activated directly from the hand; Set them first.',
    'القائمة الرئيسية':'Main menu','اللوبي الرئيسي':'Main lobby','المعلومات مخفية حتى الكشف':'Information is hidden until revealed.',
    'المنطقة':'Zone','المنفي للخصم':"Opponent's Banished Zone",'المجموعة الإضافية للخصم':"Opponent's Extra Deck",'مقبرة الخصم':"Opponent's Graveyard",'مقبرتك':'Your Graveyard',
    'مناطق الخصم الجانبية':"Opponent's Side Zones",'مناطقك الجانبية':'Your Side Zones','خانات السحر والفخ لك':'Your Spell & Trap Zones',
    'خانات السحر والفخ للخصم':"Opponent's Spell & Trap Zones",'خانات الوحوش الخمس ممتلئة.':'All five Monster Zones are occupied.',
    'خانات وحوش الخصم':"Opponent's Monster Zones",'خانات وحوشك':'Your Monster Zones','المرحلة التالية':'Next phase',
    'المرحلة الرئيسية الثانية':'Main Phase 2','مرحلة الاستعداد':'Standby Phase','مرحلة السحب':'Draw Phase','مرحلة القتال':'Battle Phase','مرحلة النهاية':'End Phase',
    'المجموعة فارغة؛ عُرضت يد تجريبية لمعاينة الواجهة فقط.':'The deck is empty; a sample hand is shown for interface preview only.',
    'المحاكاة تعرض مسارات الإجراءات؛ صلاحية تأثير كل بطاقة وتنفيذ السلاسل تحتاج محرك OCGCore وقواعد البطاقات.':'This simulation previews action flows; card effect validation and chain resolution require OCGCore and card rules.',
    'من الحلبة':'From Field','من اليد':'From Hand','مقبرة':'Graveyard','منفي':'Banished','مجموعة':'Deck','إضافية':'Extra Deck',
    'مستمر':'Continuous','مضاد':'Counter','كل السحر':'All Spells','كل الفخاخ':'All Traps','كل الوحوش':'All Monsters',
    'لا تتوفر بيانات هذه البطاقة.':'No data is available for this card.','لا توجد بطاقات إضافية بعد.':'No Extra Deck cards yet.',
    'لا توجد بطاقات جانبية بعد.':'No Side Deck cards yet.','لا توجد بطاقات مطابقة.':'No matching cards.','لا توجد مجموعات':'No decks available.',
    'لا توجد مجموعات مطابقة. أنشئ مجموعة جديدة أو استورد ملف YDK.':'No matching decks. Create a new deck or import a YDK file.',
    'لا توجد منطقة فارغة مناسبة.':'No suitable empty zone is available.','لا توجد منطقة فارغة.':'No empty zone is available.',
    'لا توجد منطقة وحوش فارغة.':'No empty Monster Zone is available.','لا يمكن استدعاء القلب في الدور نفسه الذي تم فيه الوضع.':'A Flip Summon cannot be performed on the same turn the card was Set.',
    'لا يمكن تغيير وضع الوحش في الدور الذي استُدعي فيه.':'A monster cannot change its battle position on the turn it was Summoned.',
    'لا يمكن تفعيل الفخ في الدور نفسه الذي وُضع فيه.':'A Trap cannot be activated on the same turn it was Set.',
    'لا يمكن عرض هوية البطاقة قبل كشفها.':'The card identity cannot be shown before it is revealed.',
    'لا يوجد نص وصف متاح.':'No description text is available.','لم تتوفر خانة بعد التضحية.':'No zone became available after the Tribute.',
    'لم تعد البطاقة في المقبرة.':'The card is no longer in the Graveyard.','لم يتم العثور على بطاقات.':'No cards were found.',
    'مائي':'Aqua','ثعبان البحر':'Sea Serpent','جنية':'Fairy','حشرة':'Insect','تنين':'Dragon','ديناصور':'Dinosaur','زاحف':'Reptile',
    'رعد':'Thunder','زومبي':'Zombie','ساحر':'Spellcaster','سايبرس':'Cyberse','سمكة':'Fish','شيطان':'Fiend','صخري':'Rock',
    'ناري':'Pyro','نبات':'Plant','نفسي':'Psychic','وحش مجنح':'Winged Beast','وحش إلهي':'Divine-Beast','محارب':'Warrior','محارب وحشي':'Beast-Warrior','ويرم':'Wyrm',
    'رئيسية 1':'Main 1','رئيسية 2':'Main 2','رابط':'Link','تزامني':'Synchro','إكسـيز':'Xyz','طقوس':'Ritual','طقوسي':'Ritual','اندماج':'Fusion','بندول':'Pendulum','قلب':'Flip','تأثير':'Effect','عادي':'Normal',
    'بطاقة غير معروفة':'Unknown card','بطاقة مقلوبة':'Face-down card','دفاع مكشوف':'Face-up Defense','هجوم مكشوف':'Face-up Attack','وضع · دفاع مقلوب':'Set · Face-down Defense','وضع بالتضحية':'Set by Tribute','وضع مقلوب':'Set face-down','وهمي':'Token',
    'سحر اللعب السريع لا يُفعّل في الدور نفسه بعد وضعه.':'A Quick-Play Spell cannot be activated on the same turn it was Set.',
    'إنشاء مجموعة جديدة':'Create a new deck','اسم المجموعة':'Deck name','اكتب اسم المجموعة':'Enter a deck name','حفظ':'Save','إلغاء':'Cancel','إنشاء مجموعة شخصية':'Create character deck','مجموعة شخصية جديدة':'New character deck',
    'سحر عادي':'Normal Spell','سحر اللعب السريع':'Quick-Play Spell','تجهيز':'Equip','تفعيل البطاقة':'Activate card','تفعيل السحر':'Activate Spell',
    'تفعيل السحر من اليد متاح في المرحلة الرئيسية.':'Activating a Spell from the hand is available during the Main Phase.',
    'الاستدعاء الخاص من المقبرة في هذا النموذج متاح أثناء المرحلة الرئيسية.':'In this prototype, Special Summons from the Graveyard are available during the Main Phase.',
    'اختيار الهدف وتنفيذ الضرر يحتاج إلى محرك المبارزة الحقيقي.':'Target selection and damage execution require the real duel engine.',
    'هذا الوحش يحتاج إلى استدعاء بالتضحية.':'This monster requires a Tribute Summon.','هذه البطاقة لا يمكن وضعها وضعاً عادياً من اليد.':'This card cannot be Set normally from the hand.',
    'هذه البطاقة ليست من بطاقات المجموعة الإضافية.':'This is not an Extra Deck card.','هذه البطاقة ليست وحشاً.':'This card is not a monster.',
    'هذه المنطقة فارغة.':'This zone is empty.','هذه منطقة الخصم.':"This is the opponent's zone.",'خانات السحر والفخ للخصم':"Opponent's Spell & Trap Zones",
    'تجاوز الملف الحد الأقصى: 60 رئيسية و15 إضافية و15 جانبية.':'Deck limit exceeded: 60 Main, 15 Extra, and 15 Side Deck cards.',
    'تعذر استيراد رابط المجموعة؛ قد يكون تالفاً أو تجاوز حدود البطاقات.':'Could not import the deck link; it may be invalid or exceed card limits.',
    'تعذر النسخ؛ انسخ النص يدوياً.':'Could not copy; please copy the text manually.','تعذر قراءة الملف؛ تأكد من صيغة YDK.':'Could not read the file; check that it is a valid YDK file.',
    'تم إفراغ المجموعة.':'Deck emptied.','تم إنشاء المجموعة وحفظها.':'Deck created and saved.','تم إنشاء نسخة مستقلة وحفظها ضمن مجموعاتك المعدلة.':'A separate copy was created and saved in your custom decks.',
    'تم استيراد مجموعة المشاركة بنجاح.':'Shared deck imported successfully.','تم استيراد مكتبة المجموعات.':'Deck library imported.','تم استيراد ملف YDK.':'YDK file imported.',
    'تم الاختيار':'Selected','تم الحفظ':'Saved','تم إلغاء الاختيار':'Selection cleared','تم النسخ إلى الحافظة.':'Copied to clipboard.',
    'تم تسجيل تفعيل السحر في نموذج الواجهة؛ لم يُنفذ تأثير البطاقة.':'Spell activation was recorded in the interface prototype; the card effect was not executed.',
    'تم تغيير وضع هذا الوحش بالفعل هذا الدور.':'This monster has already changed battle position this turn.',
    'تم تفعيل الوضع الداكن.':'Dark mode enabled.','تم تفعيل وضع AMOLED.':'AMOLED mode enabled.',
    'تم حفظ مستوى الذكاء المفضل؛ لا يوجد بوت فعلي في النموذج.':'Bot difficulty preference saved; this prototype has no active bot.',
    'تم حفظ مكتبة المجموعات.':'Deck library saved.','تم وضع البطاقة في وضع الدفاع المقلوب.':'Card Set in face-down Defense Position.',
    'تنزيل ملف YDK':'Download YDK file','قاعدة محلية تجريبية':'Local sample database','قالب شخصية · قابل للتخصيص':'Character template · customizable',
    'مجموعة شخصية جديدة':'New character deck','مجموعة جديدة':'New deck','مجموعة محفوظة':'Saved deck','مجموعة مشاركة':'Shared deck',
    'مجموعة شخصية جديدة +':'New character deck +','مجموعاتي المعدلة':'My custom decks','منخفضة':'Low','متوسطة':'Medium','عالية':'High',
    'مصدر بيانات تجريبي قديم - Yu-Gi-Oh':'Legacy sample data source - Yu-Gi-Oh','Yu-Gi-Oh · مصدر بيانات تجريبي قديم':'Yu-Gi-Oh · Legacy sample data source',
    'ساحة المبارزة':'Duel arena','حلبة المبارزة الكاملة':'Full duel board','سجادة المبارزة':'Duel mat','شخصيات الخصوم':'Opponent characters',
    'خيارات بدء المبارزة':'Duel start options','تفاصيل البطاقة':'Card details','تفاصيل المجموعة':'Deck details','إنشاء مجموعة شخصية':'Create character deck',
    'تصدير المجموعات':'Export decks','تأكيد الخروج':'Confirm exit','نسخ رابط المشاركة':'Copy share link','نسخ رمز المجموعة':'Copy deck code',
    'اضغط لوضع صورتك':'Tap to set your avatar','ملف المكتبة غير صالح.':'The library file is invalid.','منطقة السحر والفخ ممتلئة.':'The Spell & Trap Zone is full.',
    'يرجى تدوير الجهاز إلى الوضع الأفقي.':'Please rotate your device to landscape.','يرجى تدوير الجهاز إلى الوضع العمودي.':'Please rotate your device to portrait.',
    'تغيير وضع المعركة':'Change battle position','التالي بعد':'Next after','معلومات مخفية حتى الكشف':'Information hidden until revealed'
  }).forEach(([ar,en]) => arToEn.set(ar,en));

  const patterns = [
    [/^(\d+)\s*بطاقة$/, '$1 cards'],
    [/^(\d+)\s*بطاقات$/, '$1 cards'],
    [/^مجموعاتك\s*·\s*(\d+)$/, 'Your decks · $1'],
    [/^رئيسية\s*(\d+)$/, 'Main $1'],
    [/^(\d+)\s*\/\s*(\d+)\s*·\s*تم الاختيار$/, '$1 / $2 · Selected'],
    [/^(\d+)\s*رئيسية\s*·\s*(\d+)\s*إضافية$/, '$1 Main · $2 Extra'],
    [/^(\d+)\s*رئيسية\s*·\s*(\d+)\s*إضافية\s*·\s*(\d+)\s*جانبية$/, '$1 Main · $2 Extra · $3 Side'],
    [/^(\d+)\s*بطاقة\s*في\s*المجموعة$/, '$1 cards in deck'],
    [/^تم اختيار (.+) عشوائياً\.$/, 'Randomly selected $1.'],
    [/^تم اختيار قالب (.+) لمجموعتك\. أضف بطاقاته من محرر المجموعات\.$/, 'Selected the $1 template for your deck. Add its cards in the Deck Editor.'],
    [/^تم اختيار (.+) لمجموعتك\.$/, 'Selected $1 for your deck.'],
    [/^تم (تفعيل|إيقاف) (.+)\.$/, (_, action, item) => `${action === 'تفعيل' ? 'Enabled' : 'Disabled'} ${item}.`]
  ];
  const originalNodes = new Map();
  const originalAttrs = new WeakMap();
  const arabicRE = /[\u0600-\u06FF]/;
  let applying = false;
  let observeTarget = null;

  function translated(value) {
    const clean = value.trim();
    if (arToEn.has(clean)) return arToEn.get(clean);
    for (const [regex, result] of patterns) {
      const match = clean.match(regex);
      if (match) return typeof result === 'function' ? result(...match) : clean.replace(regex, result);
    }
    return null;
  }
  function translateTextNode(node, english) {
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) return false;
    if (english) {
      if (!arabicRE.test(raw)) return false;
      const result = translated(raw);
      if (result === null) return false;
      if (!originalNodes.has(node)) originalNodes.set(node, raw);
      const lead = raw.match(/^\s*/)?.[0] || '';
      const tail = raw.match(/\s*$/)?.[0] || '';
      const next = lead + result + tail;
      if (node.nodeValue !== next) node.nodeValue = next;
      return true;
    }
    if (originalNodes.has(node)) {
      const original = originalNodes.get(node);
      if (node.nodeValue !== original) node.nodeValue = original;
      return true;
    }
    return false;
  }
  function elementsWithin(root, selector) {
    if (!root) return [];
    const out = [];
    if (root.nodeType === Node.ELEMENT_NODE && root.matches(selector)) out.push(root);
    if (root.querySelectorAll) out.push(...root.querySelectorAll(selector));
    return out;
  }
  function translateAttributes(root, english) {
    for (const el of elementsWithin(root, '[aria-label],[title],[placeholder]')) {
      let saved = originalAttrs.get(el);
      if (!saved) { saved = new Map(); originalAttrs.set(el, saved); }
      for (const attr of ['aria-label','title','placeholder']) {
        if (!el.hasAttribute(attr)) continue;
        const raw = el.getAttribute(attr) || '';
        if (english && arabicRE.test(raw)) {
          const result = translated(raw);
          if (result !== null) { saved.set(attr, raw); if (el.getAttribute(attr) !== result) el.setAttribute(attr, result); }
        } else if (!english && saved.has(attr)) {
          const original = saved.get(attr);
          if (el.getAttribute(attr) !== original) el.setAttribute(attr, original);
        }
      }
    }
    for (const el of elementsWithin(root, '[data-back]')) {
      const label = english ? 'Back' : 'رجوع';
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
    const musicOn = document.querySelector('#setting-music-toggle')?.getAttribute('aria-pressed') === 'true';
    for (const id of ['setting-music-toggle','game-music-toggle']) {
      const el = document.getElementById(id);
      if (el && rootContains(root, el)) {
        const label = english ? (musicOn ? 'Pause music' : 'Play music') : (musicOn ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
        if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
      }
    }
    for (const el of elementsWithin(root, '[data-setting-toggle],[data-game-toggle]')) {
      const key = el.dataset.settingToggle || el.dataset.gameToggle;
      const ar = ({sound:'المؤثرات الصوتية',effects:'المؤثرات المرئية',hologram:'الهولوغرام'})[key];
      const en = ({sound:'Sound effects',effects:'Visual effects',hologram:'Hologram'})[key];
      if (ar) el.setAttribute('aria-label', english ? en : ar);
    }
  }
  function rootContains(root, el) { return root === el || !!root?.contains?.(el); }
  function walk(root, english) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest('script,style,noscript,textarea,.catalog-card,.deck-card-thumb')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) translateTextNode(node, english);
    translateAttributes(root, english);
  }
  function pruneDetachedNodes() {
    for (const node of originalNodes.keys()) if (!node.isConnected) originalNodes.delete(node);
  }
  function currentRoots() {
    const roots = [];
    const active = document.querySelector('.screen.active');
    if (active) roots.push(active);
    // These dialogs are mounted outside #app and are populated only after a click.
    // Keep their small roots observed even while closed so newly-created modal text
    // is localized immediately (without observing the whole body or card catalogue).
    for (const id of ['modal-backdrop','action-overlay','detail-overlay','game-settings-overlay','exit-confirm-overlay','toast']) {
      const el = document.getElementById(id);
      if (el) roots.push(el);
    }
    return roots;
  }
  function applyExpandedLanguage(root) {
    if (applying) return;
    applying = true;
    const english = app.dataset.language === 'en' || document.documentElement.lang === 'en';
    const roots = root ? [root] : currentRoots();
    roots.forEach(r => walk(r, english));
    pruneDetachedNodes();
    document.title = english ? 'MTG ENDLESS — Duel & Deck Studio' : 'MTG ENDLESS — واجهة المستخدم v13';
    applying = false;
  }

  // Observe only the active screen and the small, detached dialog roots. The old body-wide
  // observer scanned the card catalogue and rebuilt select controls during every mutation.
  const observer = new MutationObserver(records => {
    if (applying) return;
    const english = app.dataset.language === 'en' || document.documentElement.lang === 'en';
    const roots = new Set();
    for (const record of records) {
      if (record.type === 'characterData') {
        translateTextNode(record.target, english);
        continue;
      }
      for (const node of record.addedNodes) {
        if (node.nodeType === Node.TEXT_NODE) translateTextNode(node, english);
        else if (node.nodeType === Node.ELEMENT_NODE && !node.matches('script,style,noscript,textarea,.catalog-card,.deck-card-thumb')) roots.add(node);
      }
    }
    if (roots.size) {
      applying = true;
      roots.forEach(root => walk(root, english));
      applying = false;
      pruneDetachedNodes();
    }
  });
  function observeCurrentRoots() {
    observer.disconnect();
    for (const root of currentRoots()) observer.observe(root, {subtree:true,childList:true,characterData:true});
  }
  document.getElementById('setting-language')?.addEventListener('change', () => requestAnimationFrame(() => applyExpandedLanguage()));
  document.addEventListener('mtg:screenchange', event => requestAnimationFrame(() => {
    const screen = document.getElementById(`${event.detail?.screen || ''}-screen`);
    if (screen) applyExpandedLanguage(screen);
    observeCurrentRoots();
  }));
  for (const id of ['modal-backdrop','action-overlay','detail-overlay','game-settings-overlay','exit-confirm-overlay']) {
    const root = document.getElementById(id);
    if (root) observer.observe(root, {subtree:true,childList:true,characterData:true});
  }
  window.addEventListener('pageshow', () => { applyExpandedLanguage(); observeCurrentRoots(); });
  window.MTGExtendedLocalization = Object.freeze({apply:applyExpandedLanguage,translations:arToEn.size});
  applyExpandedLanguage();
  observeCurrentRoots();
})();
