import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://acchnncwqyidzqalyihv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_bXXY25spZPTJB7FIxkdhzQ_GcIaIFF3";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = id => document.getElementById(id);
const loginPanel = $("login-panel");
const dashboard = $("dashboard");
const loginMessage = $("login-message");
const dashboardMessage = $("dashboard-message");
let currentUser = null;
let editionId = null;

function message(el, text, isError=false) {
  el.textContent = text;
  el.style.color = isError ? "#ff9a9a" : "#b9e6c9";
}

function showLogin() {
  loginPanel.classList.remove("hidden");
  dashboard.classList.add("hidden");
}
function showDashboard() {
  loginPanel.classList.add("hidden");
  dashboard.classList.remove("hidden");
}

async function verifyAdministrator(user) {
  const { data, error } = await supabase
    .from("admin_profiles")
    .select("display_name, role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data || !data.is_active || !["super_admin","admin","editor"].includes(data.role)) {
    await supabase.auth.signOut();
    throw new Error("Esta cuenta no tiene permisos administrativos activos.");
  }
  $("admin-identity").textContent = `${data.display_name || user.email} · ${data.role}`;
}

async function loadEdition() {
  const { data, error } = await supabase.from("editions")
    .select("id, year, name, status, price, original_price, start_date, end_date, schedule_text, payment_url, capacity, confirmed_participants, description")
    .eq("year", 2027).single();
  if (error) throw error;
  editionId = data.id;
  $("edition-name").value = data.name || "";
  $("edition-status").value = data.status || "draft";
  $("price").value = data.price ?? 1999;
  $("original-price").value = data.original_price ?? 2700;
  $("start-date").value = data.start_date || "";
  $("end-date").value = data.end_date || "";
  $("capacity").value = data.capacity ?? 5;
  $("confirmed").value = data.confirmed_participants ?? 0;
  $("schedule").value = data.schedule_text || "";
  $("payment-url").value = data.payment_url || "";
  $("description").value = data.description || "";
}

async function openSession(user) {
  currentUser = user;
  await verifyAdministrator(user);
  await loadEdition();
  showDashboard();
}

$("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  message(loginMessage, "Verificando acceso…");
  const email = $("email").value.trim();
  const password = $("password").value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    message(loginMessage, "No se pudo iniciar sesión. Revisa el correo y la contraseña.", true);
    return;
  }
  try {
    await openSession(data.user);
    message(loginMessage, "");
  } catch (err) {
    await supabase.auth.signOut();
    showLogin();
    message(loginMessage, err.message || "No fue posible verificar los permisos.", true);
  }
});

$("edition-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentUser || !editionId) return;
  message(dashboardMessage, "Guardando cambios…");
  const payload = {
    name: $("edition-name").value.trim(),
    status: $("edition-status").value,
    price: Number($("price").value),
    original_price: Number($("original-price").value),
    start_date: $("start-date").value || null,
    end_date: $("end-date").value || null,
    schedule_text: $("schedule").value.trim(),
    payment_url: $("payment-url").value.trim() || null,
    capacity: Number($("capacity").value),
    confirmed_participants: Number($("confirmed").value),
    description: $("description").value.trim()
  };
  if (payload.confirmed_participants > payload.capacity) {
    message(dashboardMessage, "Los participantes confirmados no pueden superar el cupo máximo.", true);
    return;
  }
  if (payload.payment_url && !/^https:\/\/\S+/i.test(payload.payment_url)) {
    message(dashboardMessage, "El enlace de pago debe comenzar con https://", true);
    return;
  }
  const { error } = await supabase.from("editions").update(payload).eq("id", editionId);
  if (error) {
    message(dashboardMessage, "No se pudieron guardar los cambios: " + error.message, true);
    return;
  }
  message(dashboardMessage, "Cambios guardados correctamente en Supabase.");
});

$("logout-button").addEventListener("click", async () => {
  await supabase.auth.signOut();
  currentUser = null;
  editionId = null;
  showLogin();
  $("password").value = "";
  message(loginMessage, "Sesión cerrada.");
});

supabase.auth.onAuthStateChange(async (_event, session) => {
  if (!session?.user || currentUser) return;
  try {
    await openSession(session.user);
  } catch {
    await supabase.auth.signOut();
    showLogin();
  }
});

// Si ya existe una sesión guardada, validar también sus permisos antes de mostrar el panel.
const { data: { session } } = await supabase.auth.getSession();
if (session?.user) {
  try {
    await openSession(session.user);
  } catch (err) {
    await supabase.auth.signOut();
    showLogin();
    message(loginMessage, err.message || "Acceso no autorizado.", true);
  }
} else {
  showLogin();
}
