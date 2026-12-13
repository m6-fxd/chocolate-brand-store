import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Globe2,
  Languages,
  Minus,
  Moon,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  beanOptions,
  beanOptionsAr,
  categories as defaultCategories,
  coldDrinksForBox,
  milkOptions,
  milkOptionsAr,
  type MenuCategory,
  type MenuItem,
} from "./data";
import { supabase } from "./supabase";

gsap.registerPlugin(ScrollTrigger);

type Language = "en" | "ar";
type Selection = Record<string, string | string[]>;
type CartLine = {
  key: string;
  item: MenuItem;
  quantity: number;
  unitPrice: number;
  modifiers: Record<string, string>;
};

const CART_KEY = "v7-cafe-menu-cart-v1";
const THEME_KEY = "v7-cafe-menu-theme";
type Theme = "dark" | "light";
const aed = (amount: number) => `${amount.toFixed(0)} AED`;
const assetUrl = (src: string) => src.startsWith("http") ? src : `${import.meta.env.BASE_URL}${src.replace(/^\//, "")}`;
function readTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}
function isMenuCategoryList(value: unknown): value is MenuCategory[] {
  return Array.isArray(value) && value.length === 9 && value.every((entry) =>
    entry && typeof entry === "object" &&
    typeof entry.id === "number" && typeof entry.number === "string" &&
    typeof entry.title === "string" && Array.isArray(entry.items) &&
    entry.items.every((item: unknown) =>
      item && typeof item === "object" &&
      typeof (item as MenuItem).id === "string" &&
      typeof (item as MenuItem).name === "string" &&
      typeof (item as MenuItem).ar === "string" &&
      typeof (item as MenuItem).price === "number" &&
      typeof (item as MenuItem).description === "string" &&
      Array.isArray((item as MenuItem).allergens),
    ),
  );
}
const translations = {
  en: {
    menu: "MENU",
    language: "العربية",
    intro: "SCROLL TO EXPLORE",
    select: "SELECT YOUR CUP",
    temperature: "TEMPERATURE",
    size: "SIZE",
    regular: "Regular",
    small: "Small",
    hot: "Hot",
    iced: "Iced",
    cold: "Cold",
    hotIced: "Hot / Iced",
    origin: "BEAN ORIGIN",
    milk: "MILK",
    addMilk: "+3 AED",
    tasting: "TASTING NOTES",
    allergens: "ALLERGENS",
    pieces: "SERVING",
    customize: "MAKE IT YOURS",
    sparkling: "Sparkling",
    still: "Still",
    brownies: "CHOOSE YOUR THREE",
    cookies: "CHOOSE YOUR FILLING",
    box: "YOUR BOX · 12 DRINKS",
    selected: "selected",
    add: "ADD TO BAG",
    added: "ADDED TO YOUR BAG",
    comingSoon: "COMING SOON",
    soonAr: "قريباً",
    cart: "YOUR BAG",
    empty: "Your bag is waiting for something lovely.",
    total: "TOTAL",
    checkout: "SEND ORDER",
    checkoutNote: "Your order opens in WhatsApp for confirmation.",
    prev: "Previous item",
    next: "Next item",
    close: "Close bag",
    continue: "Continue exploring",
    contains: "Contains",
    menuOf: "MENU",
    drinks: "drinks",
    pcs: "pcs",
    originOne: "Ethiopian Beans · Hambela",
    originTwo: "Brazilian Beans · Dolce",
  },
  ar: {
    menu: "القائمة",
    language: "ENGLISH",
    intro: "اكتشف قائمتنا",
    select: "اختاروا مشروبكم",
    temperature: "درجة الحرارة",
    size: "الحجم",
    regular: "عادي",
    small: "صغير",
    hot: "ساخن",
    iced: "مثلج",
    cold: "بارد",
    hotIced: "ساخن / مثلج",
    origin: "مصدر البن",
    milk: "الحليب",
    addMilk: "+٣ دراهم",
    tasting: "ملاحظات التذوق",
    allergens: "مسببات الحساسية",
    pieces: "الكمية",
    customize: "اختاروا إضافاتكم",
    sparkling: "غازية",
    still: "معدنية",
    brownies: "اختاروا ثلاث نكهات",
    cookies: "اختاروا الحشوة",
    box: "بوكسكم · ١٢ مشروباً",
    selected: "تم الاختيار",
    add: "أضيفوا إلى الطلب",
    added: "أُضيف إلى طلبكم",
    comingSoon: "قريباً",
    soonAr: "قريباً",
    cart: "طلبكم",
    empty: "طلبكم بانتظار شيء لذيذ.",
    total: "الإجمالي",
    checkout: "أرسلوا الطلب",
    checkoutNote: "سيفتح طلبكم في واتساب للتأكيد.",
    prev: "الصنف السابق",
    next: "الصنف التالي",
    close: "إغلاق الطلب",
    continue: "تابعوا الاستكشاف",
    contains: "يحتوي على",
    menuOf: "القائمة",
    drinks: "مشروبات",
    pcs: "قطع",
    originOne: "البن الإثيوبي · هامبيلا",
    originTwo: "البن البرازيلي · دولتشي",
  },
} as const;

const brownieFlavours = ["Salted", "Kinder", "Saffron"];
const cookieFlavours = ["Pistachio", "Nutella", "Kinder"];
const formatOption = (value: string, language: Language) => {
  if (language === "en") return value;
  const flavourTranslations: Record<string, string> = {
    Salted: "مملح",
    Kinder: "كيندر",
    Saffron: "زعفران",
    Pistachio: "فستق",
    Nutella: "نوتيلا",
  };
  if (flavourTranslations[value]) return flavourTranslations[value];
  const index = milkOptions.indexOf(value as (typeof milkOptions)[number]);
  if (index >= 0) return milkOptionsAr[index];
  if (value === "Ethiopian Beans · Hambela") return beanOptionsAr[0];
  if (value === "Brazilian Beans · Dolce") return beanOptionsAr[1];
  return value;
};

function readCart(): CartLine[] {
  try {
    const saved = localStorage.getItem(CART_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line): line is CartLine =>
      Boolean(line && typeof line.key === "string" && line.item && Number.isFinite(line.unitPrice) && Number.isInteger(line.quantity)),
    );
  } catch {
    return [];
  }
}

function App() {
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>(defaultCategories);
  const categories = menuCategories;
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [activeSlide, setActiveSlide] = useState(0);
  const [itemIndexes, setItemIndexes] = useState<Record<number, number>>({});
  const [selection, setSelection] = useState<Selection>({});
  const [cart, setCart] = useState<CartLine[]>(readCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [addedNotice, setAddedNotice] = useState("");
  const [menuSyncNotice, setMenuSyncNotice] = useState("");
  const [isPageLoading, setIsPageLoading] = useState(true);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const artRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const t = translations[language];
  const activeCategory = categories[activeSlide];
  const itemIndex = itemIndexes[activeSlide] ?? 0;
  const currentItem = activeCategory.items[itemIndex];
  const direction = language === "ar" ? "rtl" : "ltr";
  const setSlideItemIndex = useCallback((slide: number, index: number) => {
    setItemIndexes((current) => ({ ...current, [slide]: index }));
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [direction, language]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    let active = true;
    const loadingTimer = window.setTimeout(() => setIsPageLoading(false), reducedMotion ? 450 : 1900);
    if (supabase) {
      void supabase.from("cafe_menu").select("categories").eq("id", true).maybeSingle().then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setMenuSyncNotice("Live menu could not be loaded. Showing the saved-in-site menu instead.");
          return;
        }
        if (data?.categories != null) {
          if (!isMenuCategoryList(data.categories)) {
            setMenuSyncNotice("The published menu data is invalid. Showing the built-in menu.");
            return;
          }
          setMenuCategories(data.categories);
          setMenuSyncNotice("");
        }
      });
    }
    return () => {
      active = false;
      window.clearTimeout(loadingTimer);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    gsap.fromTo(
      ".intro-kicker, .intro-title, .intro-subtitle, .intro-actions",
      { y: 25, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.9, stagger: 0.1, ease: "power3.out", delay: 0.15 },
    );
    const triggers = sectionRefs.current.slice(1).map((section) => {
      if (!section) return null;
      return ScrollTrigger.create({
        trigger: section,
        start: "top 65%",
        onEnter: () => gsap.fromTo(section.querySelectorAll(".slide-reveal"), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, ease: "power2.out" }),
      });
    });
    return () => triggers.forEach((trigger) => trigger?.kill());
  }, [reducedMotion]);

  useEffect(() => {
    const nodes = sectionRefs.current.filter((node): node is HTMLElement => Boolean(node));
    let frame = 0;
    const updateActiveSlide = () => {
      frame = 0;
      const marker = window.innerHeight * 0.42;
      const current = nodes.find((node) => {
        const bounds = node.getBoundingClientRect();
        return bounds.top <= marker && bounds.bottom > marker;
      });
      if (current) setActiveSlide(Number(current.dataset.slide));
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveSlide);
    };
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    updateActiveSlide();
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    setSelection({});
    setAddedNotice("");
  }, [currentItem?.id]);

  useEffect(() => {
    if (!addedNotice) return;
    const timeout = window.setTimeout(() => setAddedNotice(""), 1900);
    return () => window.clearTimeout(timeout);
  }, [addedNotice]);

  const jumpToSlide = useCallback((index: number) => {
    sectionRefs.current[index]?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
    setActiveSlide(index);
  }, [reducedMotion]);

  const stepItem = useCallback((slide: number, delta: number) => {
    const count = categories[slide]?.items.length ?? 0;
    if (!count) return;
    setItemIndexes((current) => {
      const index = current[slide] ?? 0;
      return { ...current, [slide]: (index + delta + count) % count };
    });
  }, [categories]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        jumpToSlide(Math.min(activeSlide + 1, categories.length - 1));
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        jumpToSlide(Math.max(activeSlide - 1, 0));
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepItem(activeSlide, language === "ar" ? -1 : 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepItem(activeSlide, language === "ar" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSlide, jumpToSlide, language, stepItem]);

  useEffect(() => {
    const node = artRef.current;
    if (!node || reducedMotion || window.matchMedia("(pointer: coarse)").matches) return;
    const xTo = gsap.quickTo(node, "x", { duration: 0.6, ease: "power3.out" });
    const yTo = gsap.quickTo(node, "y", { duration: 0.6, ease: "power3.out" });
    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const dx = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
      const dy = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
      xTo(dx * -13);
      yTo(dy * -9);
    };
    const onLeave = () => { xTo(0); yTo(0); };
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerleave", onLeave);
    return () => {
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerleave", onLeave);
    };
  }, [activeSlide, itemIndex, reducedMotion]);

  const getUnitPrice = useCallback((entry: MenuItem) => {
    const size = selection.size;
    const base = size === "Small" && entry.smallPrice ? entry.smallPrice : entry.price;
    const milk = selection.milk;
    return base + (milk && milk !== "Regular" ? 3 : 0);
  }, [selection]);

  const setOption = (name: string, value: string) => setSelection((current) => ({ ...current, [name]: value }));

  const addCurrentToCart = () => {
    if (!currentItem) return;
    const modifiers: Record<string, string> = {};
    if (currentItem.customization?.includes("bean")) modifiers.Bean = String(selection.bean || beanOptions[0]);
    if (currentItem.customization?.includes("milk")) modifiers.Milk = String(selection.milk || "Regular");
    if (currentItem.customization?.includes("temperature") && currentItem.temperature === "Hot / Iced") modifiers.Temperature = String(selection.temperature || "Hot");
    if (currentItem.customization?.includes("size")) modifiers.Size = String(selection.size || "Regular");
    if (currentItem.customization?.includes("water")) modifiers.Water = String(selection.water || "Sparkling");
    if (currentItem.customization?.includes("brownie")) modifiers.Brownies = String(selection.brownie || brownieFlavours[0]);
    if (currentItem.customization?.includes("cookie")) modifiers.Filling = String(selection.cookie || cookieFlavours[0]);
    if (currentItem.customization?.includes("box")) {
      const picks = (selection.box as string[] | undefined) || [];
      if (picks.length !== 12) {
        setAddedNotice(language === "en" ? `Choose ${12 - picks.length} more drinks for your box.` : `اختاروا ${12 - picks.length} مشروبات أخرى للبوكس.`);
        return;
      }
      const counts = picks.reduce<Record<string, number>>((acc, name) => {
        acc[name] = (acc[name] || 0) + 1;
        return acc;
      }, {});
      modifiers.Box = Object.entries(counts).map(([name, count]) => `${count}× ${name}`).join(", ");
    }
    const unitPrice = getUnitPrice(currentItem);
    const key = `${currentItem.id}-${JSON.stringify(modifiers)}`;
    setCart((existing) => {
      const found = existing.find((line) => line.key === key);
      if (found) return existing.map((line) => line.key === key ? { ...line, quantity: line.quantity + 1 } : line);
      return [...existing, { key, item: currentItem, quantity: 1, unitPrice, modifiers }];
    });
    setAddedNotice(t.added);
  };

  const updateCartQuantity = (key: string, delta: number) => {
    setCart((lines) => lines
      .map((line) => line.key === key ? { ...line, quantity: line.quantity + delta } : line)
      .filter((line) => line.quantity > 0));
  };
  const cartTotal = cart.reduce((total, line) => total + line.unitPrice * line.quantity, 0);
  const cartCount = cart.reduce((total, line) => total + line.quantity, 0);

  const sendOrder = () => {
    if (!cart.length) return;
    const text = [
      "Hello V7 CAFÉ! I'd like to place an order:",
      "",
      ...cart.map((line) => `• ${line.item.name} × ${line.quantity}${Object.keys(line.modifiers).length ? ` (${Object.entries(line.modifiers).map(([key, value]) => `${key}: ${value}`).join("; ")})` : ""} — ${aed(line.unitPrice * line.quantity)}`),
      "",
      `Total: ${aed(cartTotal)}`,
    ].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const categoryLabel = (category: MenuCategory) => language === "en" ? category.title : category.ar;
  return (
    <div className={`app-shell ${language === "ar" ? "is-arabic" : ""}`} dir={direction}>
      <header className="topbar">
        <button className="brand-lockup" type="button" onClick={() => jumpToSlide(0)} aria-label="V7 Café home">
          <span className="brand-mark">V7</span>
          <span className="brand-name">CAFÉ</span>
        </button>
        <div className="topbar-center"><span className="topbar-dot" />SPECIALTY COFFEE · UAE</div>
        <div className="topbar-actions">
          <button className="language-toggle" type="button" onClick={() => setLanguage(language === "en" ? "ar" : "en")} aria-label="Change language">
            <Languages size={16} strokeWidth={1.5} /><span>{t.language}</span>
          </button>
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-pressed={theme === "light"}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
          </button>
          <a className="menu-admin-link" href={`${import.meta.env.BASE_URL}menu-admin.html`} aria-label="Menu admin" title="Menu admin">
            <ShieldCheck size={17} strokeWidth={1.5} />
          </a>
          <button className="cart-trigger" type="button" onClick={() => setCartOpen(true)} aria-label={`${t.cart}, ${cartCount} items`}>
            <ShoppingBag size={17} strokeWidth={1.5} /><span className="cart-trigger-label">{t.cart}</span><b>{cartCount}</b>
          </button>
        </div>
      </header>

      {menuSyncNotice && <div className="menu-sync-notice" role="status">{menuSyncNotice}</div>}

      <nav className="chapter-nav" aria-label="Menu chapters">
        {categories.map((category, index) => (
          <button
            type="button"
            className={index === activeSlide ? "chapter-link is-active" : "chapter-link"}
            key={category.id}
            onClick={() => jumpToSlide(index)}
            aria-label={`${category.number} ${categoryLabel(category)}`}
            aria-current={index === activeSlide ? "step" : undefined}
          >
            <span>{category.number}</span><i />
          </button>
        ))}
        <span className="chapter-current">{activeCategory.number} <span>{categoryLabel(activeCategory)}</span></span>
      </nav>

      <main className="slides">
        <section className="menu-slide intro-slide" data-slide={0} ref={(node) => { sectionRefs.current[0] = node; }}>
          <div className="intro-image-wrap">
            <div className="intro-image" ref={artRef}>
              <img
                src={assetUrl(categories[0].image)}
                alt="A freshly poured specialty coffee"
                fetchPriority="high"
                onError={(event) => {
                  if (event.currentTarget.dataset.fallbackApplied) return;
                  event.currentTarget.dataset.fallbackApplied = "true";
                  event.currentTarget.src = assetUrl(categories[0].fallbackImage || "");
                }}
              />
              <span className="visual-orbit orbit-a" /><span className="visual-orbit orbit-b" />
              <span className="intro-image-caption">SMALL BATCH · BIG FEELING</span>
            </div>
          </div>
          <div className="intro-copy">
            <div className="intro-kicker"><span className="gold-line" /> A MODERN ARABIAN SPECIALTY CAFÉ</div>
            <div className="intro-title-wrap">
              <p className="intro-arabic" lang="ar" dir="rtl">قهوة مختصة<br />بروح عربية</p>
              <h1 className="intro-title">SAVOR<br /><em>THE MOMENT.</em></h1>
            </div>
            <p className="intro-subtitle">A slower pour. A brighter note.<br />A little ritual, made yours.</p>
            <div className="intro-actions">
              <button type="button" className="explore-button" onClick={() => jumpToSlide(1)}>{language === "en" ? "EXPLORE THE MENU" : "اكتشف القائمة"} <ArrowDown size={16} /></button>
              <span className="intro-edition">MENU · 2025 / 26</span>
            </div>
          </div>
          <div className="intro-vertical-label">A LITTLE RITUAL, MADE YOURS</div>
          <span className="slide-index">00 <span>/ 08</span></span>
        </section>

        {categories.slice(1).map((category, categoryOffset) => {
          const slideNumber = categoryOffset + 1;
          const categoryItemIndex = itemIndexes[slideNumber] ?? 0;
          const itemAtSlide = category.items[categoryItemIndex] || category.items[0];
          const temperatureLabel = itemAtSlide?.temperature === "Hot / Iced"
            ? selection.temperature === "Iced" ? t.iced : t.hot
            : itemAtSlide?.temperature === "Hot"
              ? t.hot
              : t.cold;
          const price = itemAtSlide ? getUnitPrice(itemAtSlide) : 0;
          return (
            <section
              className={`menu-slide product-slide slide-${category.id}${category.comingSoon ? " coming-soon-slide" : ""}`}
              data-slide={slideNumber}
              key={category.id}
              ref={(node) => { sectionRefs.current[slideNumber] = node; }}
            >
              <div className="slide-backdrop-text" aria-hidden="true">{category.number}</div>
              <div className={`slide-heading${slideNumber === activeSlide ? " is-current" : ""}`}>
                <span className="slide-eyebrow slide-reveal"><i />{category.eyebrow}</span>
                <span className="slide-category-ar slide-reveal" lang="ar" dir="rtl">{category.ar}</span>
                <h2 className="slide-title slide-reveal">{category.title}</h2>
                <p className="slide-subtitle slide-reveal">{category.subtitle}</p>
                <div className="slide-product-count"><span>{String(category.items.length).padStart(2, "0")}</span> {language === "en" ? "SELECTIONS" : "أصناف"}</div>
              </div>

              <div className="product-card">
              <div className="product-stage">
                <AnimatePresence mode="wait" initial={false}>
                  {itemAtSlide && (
                    <motion.div
                      className={`product-composition ${category.id === 5 || category.id === 6 ? "has-bubbles" : ""} ${category.id === 7 ? "has-melt" : ""}`}
                      key={itemAtSlide.id}
                      initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 16 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, scale: 0.97, y: -8 }}
                      transition={{ type: "spring", stiffness: 95, damping: 20, mass: 0.8 }}
                      onTouchStart={(event) => {
                        const touch = event.touches[0];
                        if (!touch) return;
                        event.currentTarget.dataset.touchStartX = String(touch.clientX);
                        event.currentTarget.dataset.touchStartY = String(touch.clientY);
                      }}
                      onTouchEnd={(event) => {
                        const startX = Number(event.currentTarget.dataset.touchStartX);
                        const startY = Number(event.currentTarget.dataset.touchStartY);
                        const touch = event.changedTouches[0];
                        if (!touch) return;
                        const dx = touch.clientX - startX;
                        const dy = touch.clientY - startY;
                        delete event.currentTarget.dataset.touchStartX;
                        delete event.currentTarget.dataset.touchStartY;
                        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                          stepItem(slideNumber, (dx < 0 ? 1 : -1) * (language === "ar" ? -1 : 1));
                        }
                      }}
                      onTouchCancel={(event) => {
                        delete event.currentTarget.dataset.touchStartX;
                        delete event.currentTarget.dataset.touchStartY;
                      }}
                    >
                      <img
                        className="product-photo"
                        src={assetUrl(itemAtSlide.image || category.image)}
                        alt={`${itemAtSlide.name} by V7 Café`}
                        loading={slideNumber > 2 ? "lazy" : "eager"}
                        onError={(event) => {
                          if (event.currentTarget.dataset.fallbackApplied) return;
                          event.currentTarget.dataset.fallbackApplied = "true";
                          event.currentTarget.src = assetUrl(itemAtSlide.fallbackImage || category.fallbackImage || "");
                        }}
                      />
                      <span className="photo-shadow" />
                      <span className="steam steam-one" /><span className="steam steam-two" />
                      <span className="product-photo-index">{String(categoryItemIndex + 1).padStart(2, "0")} / {String(category.items.length).padStart(2, "0")}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="carousel-arrows">
                  <button type="button" onClick={() => stepItem(slideNumber, -1)} aria-label={t.prev}><ArrowLeft size={17} /></button>
                  <button type="button" onClick={() => stepItem(slideNumber, 1)} aria-label={t.next}><ArrowRight size={17} /></button>
                </div>
                <div className="carousel-dots" aria-label="Choose menu item">
                  {category.items.map((entry, index) => (
                    <button className={index === categoryItemIndex ? "is-active" : ""} type="button" key={entry.id} onClick={() => setSlideItemIndex(slideNumber, index)} aria-label={`${index + 1}. ${entry.name}`} />
                  ))}
                </div>
                <div className="art-direction" aria-hidden="true"><span>{category.id === 3 ? "WHISK · POUR · REPEAT" : category.id === 5 ? "POUR · FIZZ · FLOAT" : category.id === 7 ? "WARM · MELT · SHARE" : "CRAFTED WITH INTENTION"}</span><i /></div>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {itemAtSlide && (
                  <motion.div className="item-details" key={`details-${itemAtSlide.id}`} initial={reducedMotion ? false : { opacity: 0, x: language === "ar" ? -12 : 12 }} animate={{ opacity: 1, x: 0 }} exit={reducedMotion ? undefined : { opacity: 0 }} transition={{ duration: 0.32 }}>
                    <div className="item-overline"><span>{category.number} / {String(categoryItemIndex + 1).padStart(2, "0")}</span><span className="temperature-badge"><i />{temperatureLabel}</span></div>
                    <h3 className="item-title">{itemAtSlide.name}</h3>
                    <p className="item-arabic" lang="ar" dir="rtl">{itemAtSlide.ar}</p>
                    <p className="item-description">{itemAtSlide.description}</p>
                    <p className="item-description item-description-ar" lang="ar" dir="rtl">{itemAtSlide.arDescription}</p>
                    <div className="item-meta">
                      {itemAtSlide.pieces && <span><Sparkles size={12} />{itemAtSlide.pieces}</span>}
                      {itemAtSlide.notes?.slice(0, 3).map((note) => <span className="tasting-note" key={note}>{note}</span>)}
                    </div>
                    {itemAtSlide.allergens.length > 0 && <p className="allergens"><span>{t.allergens}</span> {itemAtSlide.allergens.join(" · ")}</p>}

                    {itemAtSlide.customization?.includes("bean") && (
                      <fieldset className="option-group">
                        <legend>{t.origin}</legend>
                        {[beanOptions[0], beanOptions[1]].map((option, index) => (
                          <button key={option} type="button" className={`choice-chip ${(selection.bean || beanOptions[0]) === option ? "is-selected" : ""}`} onClick={() => setOption("bean", option)}>
                            {language === "en" ? option : beanOptionsAr[index]}{(selection.bean || beanOptions[0]) === option && <Check size={12} />}
                          </button>
                        ))}
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("temperature") && itemAtSlide.temperature === "Hot / Iced" && (
                      <fieldset className="option-group">
                        <legend>{t.temperature}</legend>
                        {["Hot", "Iced"].map((option) => <button key={option} type="button" className={`choice-chip ${(selection.temperature || "Hot") === option ? "is-selected" : ""}`} onClick={() => setOption("temperature", option)}>{language === "en" ? (option === "Hot" ? t.hot : t.iced) : option === "Hot" ? t.hot : t.iced}</button>)}
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("size") && (
                      <fieldset className="option-group">
                        <legend>{t.size}</legend>
                        {["Regular", "Small"].map((option) => <button key={option} type="button" className={`choice-chip ${(selection.size || "Regular") === option ? "is-selected" : ""}`} onClick={() => setOption("size", option)}>{option === "Regular" ? t.regular : t.small}<span>{aed(option === "Small" && itemAtSlide.smallPrice ? itemAtSlide.smallPrice : itemAtSlide.price)}</span></button>)}
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("milk") && (
                      <fieldset className="option-group">
                        <legend>{t.milk} <span className="option-surcharge">{t.addMilk}</span></legend>
                        <div className="milk-options">{milkOptions.map((option) => <button key={option} type="button" className={`choice-chip ${(selection.milk || "Regular") === option ? "is-selected" : ""}`} onClick={() => setOption("milk", option)}>{formatOption(option, language)}{option !== "Regular" && <small>+3</small>}</button>)}</div>
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("water") && (
                      <fieldset className="option-group">
                        <legend>{t.customize}</legend>
                        {["Sparkling", "Still"].map((option) => <button key={option} type="button" className={`choice-chip ${(selection.water || "Sparkling") === option ? "is-selected" : ""}`} onClick={() => setOption("water", option)}>{option === "Sparkling" ? t.sparkling : t.still}</button>)}
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("brownie") && (
                      <fieldset className="option-group">
                        <legend>{t.brownies}</legend>
                        <div className="choice-list">{brownieFlavours.map((flavour) => <button key={flavour} type="button" className={`choice-chip ${(selection.brownie || brownieFlavours[0]) === flavour ? "is-selected" : ""}`} onClick={() => setOption("brownie", flavour)}>{formatOption(flavour, language)}</button>)}</div>
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("cookie") && (
                      <fieldset className="option-group">
                        <legend>{t.cookies}</legend>
                        <div className="choice-list">{cookieFlavours.map((flavour) => <button key={flavour} type="button" className={`choice-chip ${(selection.cookie || cookieFlavours[0]) === flavour ? "is-selected" : ""}`} onClick={() => setOption("cookie", flavour)}>{formatOption(flavour, language)}</button>)}</div>
                      </fieldset>
                    )}
                    {itemAtSlide.customization?.includes("box") && (
                      <fieldset className="option-group box-picker">
                        <legend>{t.box}<span className="box-count">{(selection.box as string[] | undefined)?.length || 0} / 12</span></legend>
                        {coldDrinksForBox.map((drink) => {
                          const chosen = (selection.box as string[] | undefined) || [];
                          const count = chosen.filter((name) => name === drink.name).length;
                          return <div className="box-drink-row" key={drink.id}><span>{drink.name}</span><div><button type="button" aria-label={`Remove ${drink.name}`} disabled={!count} onClick={() => setSelection((prev) => ({ ...prev, box: chosen.filter((name, i) => name !== drink.name || i !== chosen.indexOf(drink.name)) }))}><Minus size={12} /></button><b>{count}</b><button type="button" aria-label={`Add ${drink.name}`} disabled={chosen.length >= 12} onClick={() => setSelection((prev) => ({ ...prev, box: [...((prev.box as string[] | undefined) || []), drink.name] }))}><Plus size={12} /></button></div></div>;
                        })}
                      </fieldset>
                    )}

                    <div className="item-purchase">
                      <div className="item-price">{aed(price)}<small>INCL. VAT</small></div>
                      <button className={`add-button ${addedNotice === t.added ? "is-added" : ""}`} type="button" onClick={addCurrentToCart} disabled={category.comingSoon}>
                        <span>{category.comingSoon ? t.comingSoon : addedNotice || t.add}</span>{category.comingSoon ? <Sparkles size={15} /> : addedNotice === t.added ? <Check size={16} /> : <Plus size={16} />}
                      </button>
                    </div>
                    {addedNotice && addedNotice !== t.added && <p className="validation-message" role="status">{addedNotice}</p>}
                  </motion.div>
                )}
              </AnimatePresence>
              </div>
              {category.comingSoon && <div className="coming-soon-stamp"><span>{t.comingSoon}</span><i />{t.soonAr}</div>}
              <span className="slide-index">{category.number} <span>/ 08</span></span>
            </section>
          );
        })}
      </main>

      <div className="mobile-chapter-select">
        <label htmlFor="chapter-select"><Globe2 size={14} /><span className="sr-only">Choose chapter</span></label>
        <select id="chapter-select" value={activeSlide} onChange={(event) => jumpToSlide(Number(event.target.value))}>
          {categories.map((category, index) => <option value={index} key={category.id}>{category.number} · {categoryLabel(category)}</option>)}
        </select>
        <ChevronDown size={14} />
      </div>

      <AnimatePresence>
        {cartOpen && (
          <motion.div className="cart-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}>
            <motion.aside className="cart-drawer" initial={reducedMotion ? false : { x: language === "ar" ? -32 : 32, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={reducedMotion ? undefined : { x: language === "ar" ? -32 : 32, opacity: 0 }} transition={{ type: "spring", damping: 26, stiffness: 240 }} aria-label={t.cart}>
              <div className="cart-drawer-head"><div><span className="cart-eyebrow">V7 CAFÉ · AED</span><h2>{t.cart} <span>({cartCount})</span></h2></div><button type="button" className="icon-button" onClick={() => setCartOpen(false)} aria-label={t.close}><X size={20} /></button></div>
              {cart.length === 0 ? (
                <div className="cart-empty"><ShoppingBag size={25} strokeWidth={1.2} /><p>{t.empty}</p><button type="button" onClick={() => setCartOpen(false)}>{t.continue} <ArrowRight size={14} /></button></div>
              ) : (
                <>
                  <div className="cart-lines">
                    {cart.map((line) => (
                      <article className="cart-line" key={line.key}>
                        <div className="cart-line-image"><img src={assetUrl(line.item.image || categories[0].image)} alt="" onError={(event) => { if (!event.currentTarget.dataset.fallbackApplied) { event.currentTarget.dataset.fallbackApplied = "true"; event.currentTarget.src = assetUrl(line.item.fallbackImage || categories[0].fallbackImage || ""); } }} /></div>
                        <div className="cart-line-copy">
                          <div className="cart-line-heading"><div><h3>{language === "ar" ? line.item.ar : line.item.name}</h3><span lang="ar" dir="rtl">{language === "ar" ? line.item.name : line.item.ar}</span></div><b>{aed(line.unitPrice * line.quantity)}</b></div>
                          {Object.entries(line.modifiers).map(([key, value]) => <p className="cart-modifier" key={key}>{key}: {value}</p>)}
                          <div className="quantity-stepper"><button type="button" onClick={() => updateCartQuantity(line.key, -1)} aria-label="Remove one"><Minus size={13} /></button><span>{line.quantity}</span><button type="button" onClick={() => updateCartQuantity(line.key, 1)} aria-label="Add one"><Plus size={13} /></button></div>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="cart-drawer-foot">
                    <div className="cart-total"><span>{t.total}</span><strong>{aed(cartTotal)}</strong></div>
                    <p>{t.checkoutNote}</p>
                    <button type="button" className="checkout-button" onClick={sendOrder}>{t.checkout}<ArrowRight size={15} /></button>
                  </div>
                </>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bottom-hint"><span className="hint-key">↓</span><span>{t.intro}</span></div>
      <button className="cart-float" type="button" onClick={() => setCartOpen(true)} aria-label={`${t.cart}, ${cartCount} items`}>
        <ShoppingBag size={17} /><span>{t.cart}</span><b>{cartCount}</b>{cartCount > 0 && <strong>{aed(cartTotal)}</strong>}
      </button>
      <div className="sr-only" aria-live="polite">{activeCategory.number} {categoryLabel(activeCategory)} · {currentItem?.name || "Introduction"}</div>
      <div className={`coffee-page-loader ${isPageLoading ? "is-visible" : ""}`} aria-hidden={!isPageLoading} role="status" aria-label="Pouring your coffee">
        <div className="coffee-loader-scene" aria-hidden="true">
          <div className="coffee-machine">
            <i className="coffee-machine-screen" />
            <i className="coffee-machine-controls" />
            <i className="coffee-machine-grouphead" />
            <i className="coffee-machine-nozzle" />
          </div>
          <span className="coffee-pour-stream" />
          <span className="coffee-loader-handle" />
          <span className="coffee-loader-cup"><i className="coffee-loader-liquid" /><i className="coffee-loader-ripple" /><i className="coffee-loader-rim" /></span>
          <span className="coffee-loader-saucer" />
        </div>
        <span className="coffee-loader-label">A MOMENT, FRESHLY POURED</span>
        <span className="sr-only">Pouring coffee into a cup</span>
      </div>
    </div>
  );
}

export default App;
