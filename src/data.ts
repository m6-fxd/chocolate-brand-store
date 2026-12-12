export type Temperature = "Hot" | "Cold" | "Hot / Iced" | "Hot or Iced";
export type Customization =
  | "bean"
  | "milk"
  | "temperature"
  | "size"
  | "water"
  | "brownie"
  | "cookie"
  | "box";

export interface MenuItem {
  id: string;
  name: string;
  ar: string;
  price: number;
  smallPrice?: number;
  description: string;
  arDescription: string;
  temperature: Temperature;
  allergens: string[];
  pieces?: string;
  notes?: string[];
  customization?: Customization[];
  image?: string;
  fallbackImage?: string;
}

export interface MenuCategory {
  id: number;
  number: string;
  title: string;
  ar: string;
  eyebrow: string;
  subtitle: string;
  image: string;
  fallbackImage?: string;
  items: MenuItem[];
  comingSoon?: boolean;
}

const photos = {
  coffee: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1500&q=88",
  espresso: "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=1500&q=88",
  matcha: "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=1500&q=88",
  acai: "https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=1500&q=88",
  cold: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=1500&q=88",
  water: "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=1500&q=88",
  dessert: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1500&q=88",
  bakery: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1500&q=88",
};

const fallbackPhotos: Record<string, string> = {
  [photos.coffee]: "/menu-art/coffee.svg",
  [photos.espresso]: "/menu-art/espresso.svg",
  [photos.matcha]: "/menu-art/matcha.svg",
  [photos.acai]: "/menu-art/acai.svg",
  [photos.cold]: "/menu-art/cold.svg",
  [photos.water]: "/menu-art/water.svg",
  [photos.dessert]: "/menu-art/dessert.svg",
  [photos.bakery]: "/menu-art/bakery.svg",
};

const item = (
  id: string,
  name: string,
  ar: string,
  price: number,
  description: string,
  arDescription: string,
  temperature: Temperature,
  allergens: string[] = [],
  options: Partial<Pick<MenuItem, "smallPrice" | "pieces" | "notes" | "customization" | "image">> = {},
): MenuItem => ({
  id,
  name,
  ar,
  price,
  description,
  arDescription,
  temperature,
  allergens,
  fallbackImage: options.image ? fallbackPhotos[options.image] : undefined,
  ...options,
});

const espressoItems = [
  item("espresso", "Espresso", "إسبريسو", 14, "A short, beautifully balanced shot with a lingering cocoa finish.", "جرعة قصيرة ومتوازنة بنهاية كاكاو دافئة.", "Hot", [], { notes: ["Chocolate", "Caramel"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("dirty-espresso", "Dirty Espresso", "ديرتي إسبريسو", 16, "Bright espresso poured over cold milk and velvety cream.", "إسبريسو غني فوق الحليب البارد والكريمة الناعمة.", "Cold", ["Dairy"], { notes: ["Cream", "Roast"], customization: ["bean", "milk"], image: photos.espresso }),
  item("espresso-chocolate", "Espresso Chocolate", "إسبريسو شوكلت", 16, "A deep espresso shot softened with real chocolate.", "إسبريسو عميق يلتقي بالشوكولاتة الحقيقية.", "Hot", ["Dairy"], { notes: ["Cocoa", "Roast"], customization: ["bean", "temperature", "milk"], image: photos.dessert }),
  item("americano", "Americano", "أمريكانو", 14, "Espresso opened up with clean, hot or chilled water.", "إسبريسو متوازن مع الماء الساخن أو البارد.", "Hot / Iced", [], { notes: ["Citrus", "Cocoa"], customization: ["bean", "temperature"], image: photos.espresso }),
  item("americano-cloud", "Americano Cloud", "أمريكانو كلاود", 20, "Iced Americano crowned with a soft cloud of cream.", "أمريكانو مثلج تعلوه سحابة ناعمة من الكريمة.", "Cold", ["Dairy"], { notes: ["Velvety", "Bright"], customization: ["bean", "milk"], image: photos.cold }),
  item("piccolo", "Piccolo", "بيكولو", 18, "A small, silky espresso and steamed-milk pairing.", "إسبريسو صغير مع حليب مبخر حريري.", "Hot", ["Dairy"], { notes: ["Toffee", "Milk"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("cortado", "Cortado", "كورتادو", 17, "Equal parts espresso and warm milk, smooth and focused.", "إسبريسو وحليب دافئ بنسب متوازنة.", "Hot", ["Dairy"], { notes: ["Balanced", "Sweet"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("flat-white", "Flat White", "فلات وايت", 18, "Double espresso under a fine layer of microfoam.", "جرعتان من الإسبريسو تحت طبقة رقيقة من رغوة الحليب.", "Hot", ["Dairy"], { notes: ["Silky", "Caramel"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("cappuccino", "Cappuccino", "كابتشينو", 18, "Espresso, steamed milk and a cloud of soft foam.", "إسبريسو وحليب مبخر ورغوة ناعمة.", "Hot", ["Dairy"], { notes: ["Cocoa", "Foam"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("latte", "Latte", "لاتيه", 18, "A gentle espresso blend with generous, silky milk.", "إسبريسو ناعم مع كمية وفيرة من الحليب الحريري.", "Hot / Iced", ["Dairy"], { notes: ["Soft", "Sweet"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("spanish-cortado", "Spanish Cortado", "سبانش كورتادو", 23, "A compact espresso drink with a touch of sweet condensed milk.", "إسبريسو مركز مع لمسة من الحليب المكثف المحلى.", "Hot / Iced", ["Dairy"], { notes: ["Condensed milk", "Caramel"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("spanish-latte", "Spanish Latte", "سبانش لاتيه", 24, "Espresso, silky milk and a mellow condensed-milk sweetness.", "إسبريسو وحليب حريري وحلاوة متوازنة من الحليب المكثف.", "Hot / Iced", ["Dairy"], { notes: ["Sweet cream", "Roast"], customization: ["bean", "temperature", "milk"], image: photos.espresso }),
  item("hot-chocolate", "Hot Chocolate", "هوت شوكلت", 20, "Steamed milk, whipped cream and a fine cocoa dusting.", "حليب مبخر وكريمة مخفوقة ورشة كاكاو ناعمة.", "Hot", ["Dairy"], { notes: ["Chocolate", "Cream"], customization: ["temperature", "milk"], image: photos.dessert }),
];

const matchaItems = [
  item("matcha-classic", "Classic Matcha", "ماتشا كلاسيك", 22, "Vibrant Japanese matcha, whisked slowly over ice.", "ماتشا يابانية غنية مخفوقة بعناية فوق الثلج.", "Cold", ["Dairy"], { smallPrice: 20, notes: ["Grassy", "Umami"], customization: ["size", "milk"], image: photos.matcha }),
  item("matcha-salted-caramel", "Matcha Salted Caramel", "ماتشا سولتد كراميل", 28, "Earthy matcha with a ribbon of salted caramel.", "ماتشا ترابية مع لمسة من الكراميل المملح.", "Cold", ["Dairy"], { smallPrice: 26, notes: ["Caramel", "Umami"], customization: ["size", "milk"], image: photos.matcha }),
  item("matcha-vanilla", "Matcha Vanilla", "ماتشا فانيلا", 27, "Cool matcha mellowed with fragrant vanilla.", "ماتشا باردة بنكهة الفانيلا العطرية.", "Cold", ["Dairy"], { smallPrice: 25, notes: ["Vanilla", "Fresh"], customization: ["size", "milk"], image: photos.matcha }),
  item("matcha-creme-caramel", "Matcha Crème Caramel", "ماتشا كريم كراميل", 30, "Whisked matcha layered with silky crème caramel.", "ماتشا مخفوقة بطبقات من كريم الكراميل الحريري.", "Cold", ["Dairy", "Egg"], { smallPrice: 28, notes: ["Custard", "Matcha"], customization: ["size", "milk"], image: photos.matcha }),
  item("dirty-matcha", "Dirty Matcha", "ديرتي ماتشا", 22, "Vanilla, cream and signature powder over chilled matcha.", "فانيلا وكريمة ورشة V7 المميزة فوق الماتشا الباردة.", "Cold", ["Dairy"], { notes: ["Vanilla", "Cream"], customization: ["milk"], image: photos.matcha }),
];

const coldItems = [
  item("mocha-cloud", "Mocha Cloud", "موكا كلاود", 26, "Cold coffee, deep cocoa and a floating cream cloud.", "قهوة باردة وكاكاو غني تعلوها سحابة من الكريمة.", "Cold", ["Dairy"], { notes: ["Cocoa", "Cream"], image: photos.cold }),
  item("pistachio-cloud", "Pistachio Cloud", "بستاشيو كلاود", 28, "Pistachio cream cascading over our chilled signature.", "كريمة الفستق تنساب فوق مشروبنا البارد المميز.", "Cold", ["Dairy", "Tree nuts"], { notes: ["Pistachio", "Cream"], image: photos.cold }),
  item("salted-caramel-cloud", "Salted Caramel Cloud", "سولتد كراميل كلاود", 26, "Salted caramel meets a cool, velvety cloud.", "كراميل مملح مع سحابة باردة وناعمة.", "Cold", ["Dairy"], { notes: ["Caramel", "Sea salt"], image: photos.cold }),
  item("karak-mumbai-cloud", "Karak Mumbai Cloud", "كرك مومباي كلاود", 21, "Chilled cardamom karak tea finished with a soft cloud.", "شاي كرك بارد بالهيل تعلوه سحابة كريمية ناعمة.", "Cold", ["Dairy"], { notes: ["Cardamom", "Tea"], image: photos.cold }),
  item("nutty-notes-cloud", "Nutty Notes Cloud Healthy", "نوتي نوتس كلاود صحي", 30, "Light chilled milk, toasted nuts and a wholesome blend.", "حليب بارد خفيف ومكسرات محمصة ومزيج غني بالفوائد.", "Cold", ["Dairy", "Tree nuts"], { notes: ["Toasted nuts", "Light"], image: photos.cold }),
  item("hibiscus-candy-cloud", "Hibiscus Candy Cloud", "هبسكس كاندي كلاود", 21, "Tart hibiscus, chia seeds and a hint of candy sweetness.", "كركديه منعش وبذور الشيا ولمسة من حلاوة الحلوى.", "Cold", ["Seeds"], { notes: ["Floral", "Chia"], image: photos.cold }),
  item("hibiscus-peach-cloud", "Hibiscus Peach Cloud", "هبسكس بيتش كلاود", 22, "Bright hibiscus softened by juicy peach.", "كركديه منعش مع حلاوة الخوخ العصيري.", "Cold", [], { notes: ["Peach", "Floral"], image: photos.cold }),
  item("peach-cloud", "Peach Cloud", "بيتش كلاود", 21, "A light, fragrant peach cooler with a silky finish.", "مشروب خوخ منعش وعطري بنهاية حريرية.", "Cold", [], { notes: ["Peach", "Bright"], image: photos.cold }),
  item("blue-spark-mojito", "Blue Spark Mojito", "بلو سبارك موهيتو", 18, "Mint, lemon and blueberry with bright sparkling bubbles.", "نعناع وليمون وتوت أزرق مع فقاعات منعشة.", "Cold", [], { notes: ["Mint", "Blueberry"], image: photos.cold }),
  item("red-spark-mojito", "Red Spark Mojito", "ريد سبارك موهيتو", 18, "Mint, lemon and strawberry in a sparkling glass.", "نعناع وليمون وفراولة في كوب فوار ومنعش.", "Cold", [], { notes: ["Mint", "Strawberry"], image: photos.cold }),
  item("box-friends", "Box Friends", "بوكس شلتنا", 199, "Choose any twelve cold drinks and bring the V7 table together.", "اختاروا ١٢ مشروباً بارداً واجمعوا أحبابكم حول نكهات V7.", "Cold", [], { pieces: "12 drinks", customization: ["box"], image: photos.cold }),
];

const acaiItems = [
  item("acai-smoothie", "Acai Smoothie", "أساي سموذي", 27, "Blended acai finished with crunchy peanut-butter sauce.", "أساي ممزوج مع صلصة زبدة الفول السوداني المقرمشة.", "Cold", ["Peanuts"], { smallPrice: 25, notes: ["Berry", "Peanut"], customization: ["size"], image: photos.acai }),
  item("acai-coconut", "Acai Coconut Smoothie", "أساي سموذي جوز الهند", 32, "Acai and cool coconut blended into a tropical pour.", "أساي وجوز هند بارد ممزوجان بنكهة استوائية.", "Cold", ["Coconut"], { smallPrice: 21, notes: ["Coconut", "Berry"], customization: ["size"], image: photos.acai }),
  item("acai-cloud", "Acai Smoothie Cloud", "أساي سموذي كلاود", 32, "A berry-rich acai smoothie crowned with flavoured cream.", "سموذي أساي غني بالتوت تعلوه كريمة بنكهة مميزة.", "Cold", ["Dairy"], { smallPrice: 28, notes: ["Berry", "Cream"], customization: ["size"], image: photos.acai }),
  item("acai-mango", "Acai Mango Smoothie", "أساي مانجو سموذي", 30, "Bright mango and acai blended until silky and cold.", "مانجو منعشة وأساي ممزوجان بقوام حريري وبارد.", "Cold", [], { smallPrice: 26, notes: ["Mango", "Berry"], customization: ["size"], image: photos.acai }),
  item("acai-bowl", "Acai Bowl Healthy", "أساي بول صحي", 32, "Acai topped with granola, fresh fruit and golden honey.", "أساي مع الجرانولا والفواكه الطازجة والعسل الذهبي.", "Cold", ["Nuts", "Gluten"], { pieces: "1 bowl", notes: ["Granola", "Fresh fruit"], image: photos.acai }),
  item("mini-melts-acai", "Mini Melts Acai", "أساي ميني ميلتس", 34, "Frozen acai pearls with crunchy peanuts and fresh fruit.", "حبات أساي مجمدة مع الفول السوداني المقرمش والفواكه.", "Cold", ["Peanuts"], { notes: ["Frozen berries", "Crunch"], image: photos.acai }),
];

const dripItems = [
  item("v60-classic", "V60 Classic", "V60 كلاسيك", 26, "Ethiopian Guji Hambela, naturally processed; red fruit, flowers and chocolate.", "إثيوبي قوجي هامبيلا معالجة طبيعية؛ فواكه حمراء وأزهار وشوكولاتة.", "Hot / Iced", [], { notes: ["Red fruit", "Flowers", "Chocolate"], customization: ["temperature"], image: photos.coffee }),
  item("v60-colombian-coconut", "V60 Colombian Coconut", "V60 كوكنت", 32, "Fruit-fermented Colombian Huila with tropical coconut and milk chocolate.", "كولومبي هويلا مخمر بالفواكه مع جوز الهند الاستوائي وشوكولاتة الحليب.", "Hot / Iced", ["Coconut"], { notes: ["Coconut", "Milk chocolate"], customization: ["temperature"], image: photos.coffee }),
  item("v60-tobacco", "V60 Tobacco", "V60 توباكو", 32, "Belgian specialty beans with a deep, warm tobacco aroma.", "حبوب بلجيكية مختصة برائحة التبغ العميقة والدافئة.", "Hot / Iced", [], { notes: ["Warm", "Deep"], customization: ["temperature"], image: photos.coffee }),
  item("v60-snickers", "V60 Snickers", "V60 سنكرز", 32, "Belgian specialty beans with chocolate, caramel and peanut notes.", "حبوب بلجيكية مختصة بنكهة الشوكولاتة والكراميل والفول السوداني.", "Hot / Iced", ["Peanuts"], { notes: ["Chocolate", "Caramel", "Peanut"], customization: ["temperature"], image: photos.coffee }),
  item("v60-raspberry-plombir", "V60 Raspberry Plombir", "V60 راز بيري بلومبير", 32, "Belgian specialty beans with sweet raspberry and creamy ice-cream notes.", "حبوب بلجيكية بنكهة التوت الحلو والآيس كريم الكريمي.", "Hot / Iced", ["Dairy"], { notes: ["Raspberry", "Cream"], customization: ["temperature"], image: photos.coffee }),
  item("v60-choco-cherry", "V60 Choco Cherry", "V60 جوكو جيري", 32, "Rich chocolate paired with juicy cherry in Belgian specialty beans.", "شوكولاتة غنية مع كرز عصيري في حبوب بلجيكية مختصة.", "Hot / Iced", [], { notes: ["Chocolate", "Cherry"], customization: ["temperature"], image: photos.coffee }),
  item("v60-creme-brulee", "V60 Crème Brûlée", "V60 كريم بروليه", 32, "Belgian specialty beans with a creamy, caramelised brûlée finish.", "حبوب بلجيكية مختصة بنكهة كريم بروليه الكريمية والمكرملة.", "Hot / Iced", ["Dairy", "Egg"], { notes: ["Custard", "Caramel"], customization: ["temperature"], image: photos.coffee }),
  item("v60-red-bull", "V60 Red Bull", "V60 ريد بول", 32, "Sweet-tangy energy-drink notes, caramel and candy.", "نكهات مشروب طاقة حلوة وحامضة مع الكراميل والحلوى.", "Hot / Iced", [], { notes: ["Candy", "Caramel"], customization: ["temperature"], image: photos.coffee }),
  item("todays-coffee", "Today's Coffee", "قهوة اليوم كلاسيك", 18, "Ethiopian Guji Hambela with red fruit, flowers and chocolate notes.", "إثيوبي قوجي هامبيلا مع نكهات الفواكه الحمراء والأزهار والشوكولاتة.", "Hot / Iced", [], { notes: ["Red fruit", "Flowers", "Chocolate"], customization: ["temperature"], image: photos.coffee }),
  item("cold-brew-choco-cherry", "Cold Brew Choco Cherry", "كولد برو جوكو جيري", 21, "Slow-steeped Belgian-bean cold brew with chocolate and cherry.", "قهوة باردة محضرة ببطء من حبوب بلجيكية مع الشوكولاتة والكرز.", "Cold", [], { notes: ["Chocolate", "Cherry"], image: photos.cold }),
];

const dessertItems = [
  item("classic-chocolate-basbousa", "Classic Chocolate Basbousa", "بسبوسة كلاسيك بالشوكولاتة", 24, "Warm semolina cake with qishta cream and a light chocolate sauce.", "كيكة سميد دافئة مع القشطة وصلصة شوكولاتة خفيفة.", "Hot", ["Dairy", "Gluten"], { pieces: "1 piece", notes: ["Qishta", "Chocolate"], image: photos.dessert }),
  item("qishta-basbousa", "Qishta Toasted Milk Basbousa", "بسبوسة القشطة بالحليب المحموس", 25, "Golden basbousa layered with silky qishta and toasted milk.", "بسبوسة ذهبية بطبقات من القشطة الحريرية والحليب المحموس.", "Hot", ["Dairy", "Gluten"], { pieces: "1 piece", notes: ["Qishta", "Toasted milk"], image: photos.dessert }),
  item("melt-chocolate-dessert", "Melt Chocolate Dessert", "حلا ملت شوكولاتة", 27, "A delicate shell giving way to flowing molten chocolate.", "قشرة رقيقة تنساب منها الشوكولاتة الدافئة.", "Hot", ["Dairy", "Gluten", "Egg"], { pieces: "1 piece", notes: ["Molten chocolate"], image: photos.dessert }),
  item("kinder-bites-dessert", "Kinder Bites Dessert", "حلا الكندر بايتس", 22, "Soft little bites layered with creamy hazelnut chocolate.", "لقيمات طرية بطبقات من شوكولاتة البندق الكريمية.", "Cold", ["Dairy", "Hazelnuts"], { pieces: "1 piece", notes: ["Hazelnut", "Cream"], image: photos.dessert }),
  item("brownies", "Brownies", "براونيز", 24, "Three fudgy brownie pieces; choose your signature finish.", "ثلاث قطع براونيز غنية؛ اختاروا الإضافة المفضلة.", "Cold", ["Dairy", "Gluten", "Egg"], { pieces: "3 pieces", customization: ["brownie"], image: photos.dessert }),
  item("crunchy-chocolate-cookie", "Crunchy Chocolate Cookie", "كوكيز شوكلت", 18, "A crisp-edged cookie with a soft, chocolate-filled centre.", "كوكيز مقرمشة الأطراف بقلب طري محشو بالشوكولاتة.", "Hot", ["Dairy", "Gluten", "Egg"], { pieces: "1 piece", notes: ["Chocolate centre"], image: photos.dessert }),
  item("cup-cookies", "Cup Cookies", "كب كوكيز", 26, "Three tender cup cookies with a filling of your choice.", "ثلاث قطع كوكيز طرية بالحشوة التي تختارونها.", "Cold", ["Dairy", "Gluten", "Egg"], { pieces: "3 pieces", customization: ["cookie"], image: photos.dessert }),
  item("banana-pudding", "Banana Pudding", "بنانا بودينغ", 28, "Banana, biscuit and soft cream layered spoon by spoon.", "موز وبسكويت وكريمة ناعمة في طبقات لذيذة.", "Cold", ["Dairy", "Gluten"], { pieces: "1 piece", notes: ["Banana", "Biscuit"], image: photos.dessert }),
  item("pecan-cheesecake", "Pecan Cheesecake", "تشيز كيك بيكان", 30, "Creamy baked cheesecake with toasted pecan.", "تشيز كيك كريمي مخبوز مع جوز البيكان المحمص.", "Cold", ["Dairy", "Gluten", "Egg", "Pecan"], { pieces: "1 piece", notes: ["Cream cheese", "Pecan"], image: photos.dessert }),
];

const bakeryItems = [
  item("crunchy-cheese-toast", "Crunchy Cheese Toast", "كرانشي توست تشيز", 22, "Golden toasted sourdough with a generous cheese pull.", "ساوردو محمص ذهبي مع جبنة ذائبة وغنية.", "Hot", ["Dairy", "Gluten"], { pieces: "1 piece", image: photos.bakery }),
  item("crunchy-caramel-cream-toast", "Crunchy Caramel Cream Toast", "كرانشي توست قشطة كراميل", 22, "Crisp toast with lush cream and a ribbon of caramel.", "توست مقرمش مع القشطة الغنية ولمسة من الكراميل.", "Hot", ["Dairy", "Gluten"], { pieces: "1 piece", image: photos.bakery }),
  item("spicy-avocado-tuna", "Spicy Avocado Tuna Sandwich", "تونة أفوكادو سبايسي ساندويتش", 32, "Sourdough, ripe avocado and spiced tuna, made to order.", "ساوردو وأفوكادو ناضج وتونة متبلة تحضر عند الطلب.", "Cold", ["Fish", "Gluten"], { pieces: "1 piece", image: photos.bakery }),
  item("pesto-halloumi", "Pesto Halloumi Sandwich", "بيستو حلومي ساندويتش", 30, "Warm halloumi, fragrant pesto and fresh sourdough.", "حلومي دافئ وبيستو عطري وخبز ساوردو طازج.", "Hot", ["Dairy", "Gluten", "Tree nuts"], { pieces: "1 piece", image: photos.bakery }),
  item("pesto-labneh", "Pesto Labneh Sandwich", "بيستو لبنة ساندويتش", 28, "Creamy labneh, basil pesto and toasted sourdough.", "لبنة كريمية وبيستو ريحان وخبز ساوردو محمص.", "Cold", ["Dairy", "Gluten", "Tree nuts"], { pieces: "1 piece", image: photos.bakery }),
  item("sourdough-avocado-omelette", "Sourdough Avocado Omelette", "ساوردو أفوكادو أومليت", 34, "Soft omelette, ripe avocado and crisp sourdough.", "أومليت طري وأفوكادو ناضج مع ساوردو مقرمش.", "Hot", ["Egg", "Gluten"], { pieces: "1 piece", image: photos.bakery }),
];

export const categories: MenuCategory[] = [
  { id: 0, number: "00", title: "THE V7 EDIT", ar: "قائمة V7", eyebrow: "A MODERN ARABIAN SPECIALTY CAFÉ", subtitle: "A slower pour. A brighter note. A little ritual, made yours.", image: photos.coffee, fallbackImage: "/menu-art/coffee.svg", items: [] },
  { id: 1, number: "01", title: "DRIP COFFEE", ar: "مشروبات القهوة المقطرة", eyebrow: "SINGLE ORIGIN · SLOW POUR", subtitle: "Patiently brewed, distinctly expressive. Find your cup in the details.", image: photos.coffee, fallbackImage: "/menu-art/coffee.svg", items: dripItems },
  { id: 2, number: "02", title: "ESPRESSO DRINKS", ar: "مشروبات الإسبريسو", eyebrow: "DIALLED IN · POURED WITH CARE", subtitle: "Two origins. A considered dose. The ritual that starts it all.", image: photos.espresso, fallbackImage: "/menu-art/espresso.svg", items: espressoItems },
  { id: 3, number: "03", title: "MATCHA DRINKS", ar: "مشروبات الماتشا", eyebrow: "STONE-GROUND · WHISKED TO ORDER", subtitle: "Vivid green, velvet-smooth, and made for your kind of day.", image: photos.matcha, fallbackImage: "/menu-art/matcha.svg", items: matchaItems },
  { id: 4, number: "04", title: "ACAI DRINKS & BOWLS", ar: "مشروبات ومنتجات الأساي", eyebrow: "BERRY BRIGHT · ALWAYS COLD", subtitle: "Deep berry, tropical notes, and a little crunch in every spoon.", image: photos.acai, fallbackImage: "/menu-art/acai.svg", items: acaiItems },
  { id: 5, number: "05", title: "V7 COLD DRINKS", ar: "مشروبات V7 الباردة", eyebrow: "CLOUDS · SPARK · SOMETHING NEW", subtitle: "Creamy clouds and sparkling, fruit-bright refreshment.", image: photos.cold, fallbackImage: "/menu-art/cold.svg", items: coldItems },
  { id: 6, number: "06", title: "WATER", ar: "المياه", eyebrow: "A CLEAR PAUSE", subtitle: "A little stillness, with or without the sparkle.", image: photos.water, fallbackImage: "/menu-art/water.svg", items: [item("water", "V7 Water", "مياه V7", 7, "Choose sparkling or still. Chilled and served with care.", "اختاروا المياه الغازية أو المعدنية، باردة وتقدم بعناية.", "Cold", [], { customization: ["water"], image: photos.water })] },
  { id: 7, number: "07", title: "DESSERTS", ar: "الحلويات", eyebrow: "A LITTLE SOMETHING AFTER", subtitle: "Warm centres, silky qishta, and the good kind of last bite.", image: photos.dessert, fallbackImage: "/menu-art/dessert.svg", items: dessertItems },
  { id: 8, number: "08", title: "BAKERY & BREAKFAST", ar: "المخبوزات والإفطار", eyebrow: "ON THE WAY TO YOUR TABLE", subtitle: "Something warm is in the making. We can't wait to share it.", image: photos.bakery, fallbackImage: "/menu-art/bakery.svg", items: bakeryItems, comingSoon: true },
];

export const coldDrinksForBox = coldItems.filter((drink) => drink.id !== "box-friends");
export const beanOptions = ["Ethiopian Beans · Hambela", "Brazilian Beans · Dolce"] as const;
export const beanOptionsAr = ["البن الإثيوبي · هامبيلا", "البن البرازيلي · دولتشي"] as const;
export const milkOptions = ["Regular", "Lactose-Free", "Coconut", "Almond", "Oat"] as const;
export const milkOptionsAr = ["عادي", "خالي من اللاكتوز", "جوز الهند", "اللوز", "الشوفان"] as const;
