import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Check, LogOut, Plus, Save, Trash2 } from "lucide-react";
import { categories as defaultCategories, type Customization, type MenuCategory, type MenuItem, type Temperature } from "./data";
import { supabase } from "./supabase";

const customizationOptions: Customization[] = ["bean", "milk", "temperature", "size", "water", "brownie", "cookie", "box"];
const temperatures: Temperature[] = ["Hot", "Cold", "Hot / Iced"];
const cloneDefaults = () => structuredClone(defaultCategories) as MenuCategory[];

type Draft = {
  name: string;
  ar: string;
  price: string;
  smallPrice: string;
  description: string;
  arDescription: string;
  temperature: Temperature;
  allergens: string;
  pieces: string;
  notes: string;
  customization: Customization[];
  image: string;
};

const blankDraft = (): Draft => ({
  name: "",
  ar: "",
  price: "",
  smallPrice: "",
  description: "",
  arDescription: "",
  temperature: "Cold",
  allergens: "",
  pieces: "",
  notes: "",
  customization: [],
  image: "",
});

const toDraft = (item: MenuItem): Draft => ({
  name: item.name,
  ar: item.ar,
  price: String(item.price),
  smallPrice: item.smallPrice == null ? "" : String(item.smallPrice),
  description: item.description,
  arDescription: item.arDescription,
  temperature: item.temperature === "Hot or Iced" ? "Hot / Iced" : item.temperature,
  allergens: item.allergens.join(", "),
  pieces: item.pieces || "",
  notes: item.notes?.join(", ") || "",
  customization: item.customization || [],
  image: item.image || "",
});

function MenuAdmin() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [adminToken, setAdminToken] = useState("");
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>(cloneDefaults);
  const [categoryId, setCategoryId] = useState(1);
  const [itemId, setItemId] = useState("");
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [hasPublishedMenu, setHasPublishedMenu] = useState(false);

  const category = useMemo(
    () => menuCategories.find((entry) => entry.id === categoryId) || menuCategories.find((entry) => entry.id !== 0),
    [categoryId, menuCategories],
  );
  const selectedItem = category?.items.find((entry) => entry.id === itemId);

  const notify = (text: string, isError = false) => {
    setMessage(text);
    setMessageIsError(isError);
  };

  async function invokeAdmin<T>(body: Record<string, unknown>, token?: string): Promise<T> {
    if (!supabase) throw new Error("Supabase is not configured for this site.");
    const { data, error } = await supabase.functions.invoke<T>("menu-admin", {
      body,
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    });
    if (error) {
      if ("context" in error && error.context instanceof Response) {
        const responseBody = await error.context.clone().json() as { error?: unknown };
        if (typeof responseBody.error === "string") throw new Error(responseBody.error);
      }
      throw error;
    }
    if (!data) throw new Error("The menu admin service returned an empty response.");
    return data;
  }

  async function loadMenu(token: string) {
    const { categories } = await invokeAdmin<{ categories: MenuCategory[] | null }>({ action: "load" }, token);
    if (!categories) {
      setMenuCategories(cloneDefaults());
      setHasPublishedMenu(false);
      setCategoryId(1);
      setItemId("");
      notify("No shared menu yet. Review these defaults, then publish to make them live.");
      return;
    }
    if (!Array.isArray(categories) || !categories.every((entry) => entry && typeof entry === "object" && Array.isArray(entry.items))) {
      throw new Error("The saved menu data is invalid. The live menu was not changed.");
    }
    setMenuCategories(categories);
    setHasPublishedMenu(true);
    const first = categories.find((entry) => entry.id !== 0);
    setCategoryId(first?.id || 1);
    setItemId(first?.items[0]?.id || "");
    notify("Shared menu loaded.");
  }

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = sessionStorage.getItem("cafe-menu-admin-session");
      if (!token) {
        setChecking(false);
        return;
      }
      try {
        await loadMenu(token);
        if (active) {
          setAdminToken(token);
          setAuthorized(true);
        }
      } catch (error) {
        sessionStorage.removeItem("cafe-menu-admin-session");
        if (active) notify(error instanceof Error ? error.message : "Could not verify administrator access.", true);
      } finally {
        if (active) setChecking(false);
      }
    }
    void restoreSession();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (selectedItem) setDraft(toDraft(selectedItem));
    else setDraft(blankDraft());
  }, [selectedItem]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return notify("Supabase is not configured for this site.", true);
    setBusy(true);
    notify("");
    try {
      const { token } = await invokeAdmin<{ token: string }>({ action: "login", code: accessCode });
      if (typeof token !== "string" || !token) throw new Error("The admin service did not issue a session.");
      await loadMenu(token);
      sessionStorage.setItem("cafe-menu-admin-session", token);
      setAdminToken(token);
      setAuthorized(true);
      setAccessCode("");
    } catch (error) {
      sessionStorage.removeItem("cafe-menu-admin-session");
      setAuthorized(false);
      notify(error instanceof Error ? error.message : "Could not verify the administrator access code.", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    sessionStorage.removeItem("cafe-menu-admin-session");
    setAdminToken("");
    setAuthorized(false);
    notify("Signed out.");
  }

  function updateDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function buildDraftItem(): MenuItem | null {
    if (!category || !itemId) return null;
    const price = Number(draft.price);
    const smallPrice = draft.smallPrice.trim() ? Number(draft.smallPrice) : undefined;
    if (!draft.name.trim() || !draft.ar.trim() || !draft.description.trim() || !draft.arDescription.trim() || !Number.isFinite(price) || price <= 0) {
      notify("Complete both languages and enter a valid price above zero.", true);
      return null;
    }
    if (smallPrice !== undefined && (!Number.isFinite(smallPrice) || smallPrice <= 0)) {
      notify("Enter a valid small-size price or leave it empty.", true);
      return null;
    }
    return {
      id: itemId,
      name: draft.name.trim(),
      ar: draft.ar.trim(),
      price,
      ...(smallPrice ? { smallPrice } : {}),
      description: draft.description.trim(),
      arDescription: draft.arDescription.trim(),
      temperature: draft.temperature,
      allergens: draft.allergens.split(",").map((value) => value.trim()).filter(Boolean),
      ...(draft.pieces.trim() ? { pieces: draft.pieces.trim() } : {}),
      ...(draft.notes.trim() ? { notes: draft.notes.split(",").map((value) => value.trim()).filter(Boolean) } : {}),
      ...(draft.customization.length ? { customization: draft.customization } : {}),
      ...(draft.image.trim() ? { image: draft.image.trim() } : {}),
      ...(selectedItem?.fallbackImage ? { fallbackImage: selectedItem.fallbackImage } : {}),
    };
  }

  function chooseCategory(nextId: number) {
    setCategoryId(nextId);
    const nextCategory = menuCategories.find((entry) => entry.id === nextId);
    setItemId(nextCategory?.items[0]?.id || "");
  }

  function addItem() {
    if (!category) return;
    const id = `new-${crypto.randomUUID()}`;
    setMenuCategories((current) => current.map((entry) => entry.id === category.id
      ? { ...entry, items: [...entry.items, { id, name: "", ar: "", price: 0, description: "", arDescription: "", temperature: "Cold", allergens: [] }] }
      : entry));
    setItemId(id);
    setDraft(blankDraft());
    notify("New item added. Save its details, then publish the menu.");
  }

  function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!category || !itemId) return;
    const item = buildDraftItem();
    if (!item) return;
    setMenuCategories((current) => current.map((entry) => entry.id === category.id
      ? { ...entry, items: entry.items.map((candidate) => candidate.id === itemId ? item : candidate) }
      : entry));
    notify("Item saved as a draft. Publish the menu to make it live.");
  }

  function deleteItem() {
    if (!category || !selectedItem) return;
    if (!window.confirm(`Remove "${selectedItem.name || "this menu item"}"? This takes effect only after you publish.`)) return;
    const remaining = category.items.filter((item) => item.id !== itemId);
    setMenuCategories((current) => current.map((entry) => entry.id === category.id ? { ...entry, items: remaining } : entry));
    setItemId(remaining[0]?.id || "");
    notify("Item removed from the draft. Publish the menu to make it live.");
  }

  async function publishMenu() {
    if (!supabase) return notify("Supabase is not configured for this site.", true);
    const currentItem = buildDraftItem();
    if (!currentItem || !category) return;
    const categoriesToPublish = menuCategories.map((entry) => entry.id === category.id
      ? { ...entry, items: entry.items.map((item) => item.id === itemId ? currentItem : item) }
      : entry);
    if (!categoriesToPublish.every((entry) => Array.isArray(entry.items) && entry.items.every((item) => item.name.trim() && item.ar.trim() && item.price > 0))) {
      return notify("Finish or remove every incomplete menu item before publishing.", true);
    }
    setBusy(true);
    notify("");
    try {
      await invokeAdmin({ action: "publish", categories: categoriesToPublish }, adminToken);
      setMenuCategories(categoriesToPublish);
      setHasPublishedMenu(true);
      notify("Published to the shared menu. Reload the live menu to see your changes.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not publish the menu.", true);
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return <main className="menu-admin-page"><div className="admin-loading"><span className="coffee-loader-cup" />Checking admin access…</div></main>;
  }

  if (!authorized) {
    return (
      <main className="menu-admin-page">
        <header className="menu-admin-header"><a className="admin-brand" href="./"><span>V7</span> CAFÉ</a><a className="admin-back-link" href="./"><ArrowLeft size={15} /> View menu</a></header>
        <section className="admin-login-card">
          <span className="admin-kicker">V7 CAFÉ · PRIVATE WORKSPACE</span>
          <h1>Menu<br /><em>management.</em></h1>
          <p>Enter your administrator access code to edit and publish the live menu.</p>
          <form onSubmit={handleSignIn} className="menu-admin-form">
            <label>Access code<input type="password" autoComplete="current-password" value={accessCode} onChange={(event) => setAccessCode(event.target.value)} required /></label>
            <button type="submit" className="admin-primary-button" disabled={busy}>{busy ? "Checking access…" : "Enter workspace"} <ArrowLeft size={15} /></button>
          </form>
          {message && <p className={`admin-status ${messageIsError ? "is-error" : ""}`} role="status">{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="menu-admin-page">
      <header className="menu-admin-header">
        <a className="admin-brand" href="./"><span>V7</span> CAFÉ <small>MENU ADMIN</small></a>
        <div className="menu-admin-header-actions"><a className="admin-back-link" href="./"><ArrowLeft size={15} /> View live menu</a><button type="button" className="admin-signout" onClick={handleSignOut}><LogOut size={15} /> Sign out</button></div>
      </header>
      <div className="menu-admin-layout">
        <section className="admin-page-heading">
          <span className="admin-kicker">YOUR MENU · YOUR WAY</span>
          <h1>Make it<br /><em>delicious.</em></h1>
          <p>Edit bilingual names, descriptions, prices, serving details, options, and photography. Changes remain a draft until published.</p>
          <div className={`publish-state ${hasPublishedMenu ? "is-live" : ""}`}><span />{hasPublishedMenu ? "Live menu connected" : "First publish needed"}</div>
        </section>

        <section className="menu-editor">
          <div className="editor-toolbar">
            <label>CHAPTER
              <select value={category?.id ?? 1} onChange={(event) => chooseCategory(Number(event.target.value))}>
                {menuCategories.filter((entry) => entry.id !== 0).map((entry) => <option value={entry.id} key={entry.id}>{entry.number} · {entry.title}</option>)}
              </select>
            </label>
            <button type="button" className="admin-add-button" onClick={addItem}><Plus size={15} /> Add menu item</button>
          </div>

          <div className="editor-workspace">
            <aside className="editor-item-list" aria-label="Items in selected chapter">
              <div className="editor-list-heading">{category?.items.length || 0} ITEMS</div>
              {category?.items.map((item) => (
                <button type="button" key={item.id} className={`editor-item-button ${item.id === itemId ? "is-selected" : ""}`} onClick={() => setItemId(item.id)}>
                  <span><b>{item.name || "New item"}</b><small lang="ar" dir="rtl">{item.ar || "عنصر جديد"}</small></span><i>{item.price || "—"}</i>
                </button>
              ))}
              {!category?.items.length && <p className="editor-empty">No items in this chapter. Add one to begin.</p>}
            </aside>

            {itemId && (
              <form className="menu-admin-form editor-form" onSubmit={saveItem}>
                <div className="editor-form-title"><div><span className="admin-kicker">MENU ITEM</span><h2>{selectedItem?.name || "New item"}</h2></div>{selectedItem && <button type="button" className="admin-delete-button" onClick={deleteItem} aria-label="Delete item"><Trash2 size={16} /></button>}</div>
                <div className="editor-fields">
                  <label>English name<input maxLength={70} value={draft.name} onChange={(event) => updateDraft("name", event.target.value)} required /></label>
                  <label>Arabic name<input dir="rtl" maxLength={100} value={draft.ar} onChange={(event) => updateDraft("ar", event.target.value)} required /></label>
                  <label>Price (AED)<input type="number" min="0.01" step="1" value={draft.price} onChange={(event) => updateDraft("price", event.target.value)} required /></label>
                  <label>Small price (optional)<input type="number" min="0.01" step="1" value={draft.smallPrice} onChange={(event) => updateDraft("smallPrice", event.target.value)} /></label>
                  <label>Temperature<select value={draft.temperature} onChange={(event) => updateDraft("temperature", event.target.value as Temperature)}>{temperatures.map((value) => <option key={value}>{value}</option>)}</select></label>
                  <label>Serving / pieces<input maxLength={40} value={draft.pieces} onChange={(event) => updateDraft("pieces", event.target.value)} placeholder="e.g. 3 pieces" /></label>
                  <label className="field-wide">Description<textarea maxLength={300} rows={3} value={draft.description} onChange={(event) => updateDraft("description", event.target.value)} required /></label>
                  <label className="field-wide">Arabic description<textarea dir="rtl" maxLength={300} rows={3} value={draft.arDescription} onChange={(event) => updateDraft("arDescription", event.target.value)} required /></label>
                  <label>Allergens (comma separated)<input value={draft.allergens} onChange={(event) => updateDraft("allergens", event.target.value)} placeholder="Dairy, Nuts" /></label>
                  <label>Tasting notes (comma separated)<input value={draft.notes} onChange={(event) => updateDraft("notes", event.target.value)} placeholder="Cocoa, Caramel" /></label>
                  <label className="field-wide">Product image URL<input type="url" value={draft.image} onChange={(event) => updateDraft("image", event.target.value)} placeholder="https://…" /></label>
                  <fieldset className="field-wide customization-picker"><legend>Available customizations</legend>{customizationOptions.map((option) => <label key={option}><input type="checkbox" checked={draft.customization.includes(option)} onChange={(event) => updateDraft("customization", event.target.checked ? [...draft.customization, option] : draft.customization.filter((value) => value !== option))} />{option}</label>)}</fieldset>
                </div>
                <div className="editor-actions"><button type="submit" className="admin-secondary-button"><Save size={15} /> Save draft</button><button type="button" className="admin-primary-button" onClick={publishMenu} disabled={busy}><Check size={15} /> {busy ? "Publishing…" : "Publish menu"}</button></div>
                {message && <p className={`admin-status ${messageIsError ? "is-error" : ""}`} role="status">{message}</p>}
              </form>
            )}
          </div>
          {!itemId && <p className="editor-empty editor-empty-main">Select an item or add one to edit this chapter.</p>}
        </section>
      </div>
    </main>
  );
}

export default MenuAdmin;
