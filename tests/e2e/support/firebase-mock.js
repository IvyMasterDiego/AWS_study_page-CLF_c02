/* Sustituto de Firebase (compat) para las pruebas.
   Se sirve en lugar de los scripts de gstatic.com, así las pruebas nunca tocan
   el proyecto real. Guarda cuentas y documentos en localStorage ("__fbmock"),
   para que sobrevivan a una recarga dentro del mismo contexto de prueba. */
(function () {
  if (window.firebase) return;   /* los 3 scripts (app/auth/firestore) cargan este mismo archivo */

  const KEY = "__fbmock";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const state = Object.assign({ users: {}, docs: {}, current: null, calls: [] }, load());
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const err = code => Object.assign(new Error(code), { code });
  const userObj = email => (email ? { uid: "uid-" + email.split("@")[0], email } : null);

  const listeners = [];
  const emit = () => listeners.forEach(fn => fn(userObj(state.current)));

  const auth = {
    get currentUser() { return userObj(state.current); },
    onAuthStateChanged(fn) { listeners.push(fn); setTimeout(() => fn(userObj(state.current)), 0); return () => {}; },
    async createUserWithEmailAndPassword(email, pass) {
      state.calls.push(["create", email]);
      if (state.users[email]) throw err("auth/email-already-in-use");
      state.users[email] = pass; state.current = email; save(); emit();
      return { user: userObj(email) };
    },
    async signInWithEmailAndPassword(email, pass) {
      state.calls.push(["signIn", email]);
      if (state.users[email] !== pass) throw err("auth/invalid-credential");
      state.current = email; save(); emit();
      return { user: userObj(email) };
    },
    async signOut() { state.current = null; save(); emit(); },
  };

  const firestore = {
    collection(c) {
      return {
        doc(id) {
          const path = c + "/" + id;
          return {
            async get() { const d = state.docs[path]; return { exists: !!d, data: () => d }; },
            async set(v) { state.docs[path] = JSON.parse(JSON.stringify(v)); state.calls.push(["set", path]); save(); },
          };
        },
      };
    },
  };

  window.firebase = {
    initializeApp(cfg) { state.config = { projectId: cfg.projectId }; save(); return {}; },
    auth: () => auth,
    firestore: () => firestore,
  };
})();
