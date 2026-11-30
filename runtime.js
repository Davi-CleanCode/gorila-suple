/* Gorila Suple – mini template runtime (renders {{holes}}, <sc-for>, <sc-if>, onX handlers) */
(function (g) {
  function get(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  function interp(str, scope) {
    return str.replace(/\{\{\s*([^}]+?)\s*\}\}/g, function (_, p) { var v = get(scope, p); return v == null ? '' : String(v); });
  }
  function renderChildren(src, dest, scope, doc) {
    for (var n = src.firstChild; n; n = n.nextSibling) renderNode(n, dest, scope, doc);
  }
  function renderNode(n, dest, scope, doc) {
    if (n.nodeType === 3) { dest.appendChild(doc.createTextNode(interp(n.nodeValue, scope))); return; }
    if (n.nodeType !== 1) return;
    var tag = n.tagName.toLowerCase();
    if (tag === 'sc-for') {
      var m = (n.getAttribute('list') || '').match(WHOLE);
      var list = m ? get(scope, m[1]) : null, as = n.getAttribute('as') || 'item';
      (list || []).forEach(function (item, i) {
        var s = Object.create(scope); s[as] = item; s.$index = i;
        renderChildren(n.content || n, dest, s, doc);
      });
      return;
    }
    if (tag === 'sc-if') {
      var mm = (n.getAttribute('value') || '').match(WHOLE);
      if (mm && get(scope, mm[1])) renderChildren(n.content || n, dest, scope, doc);
      return;
    }
    var el = doc.createElement(n.tagName);
    for (var i = 0; i < n.attributes.length; i++) {
      var a = n.attributes[i], name = a.name, val = a.value, w = val.match(WHOLE);
      if (/^hint-/.test(name)) continue;
      if (/^on[a-z]+$/i.test(name) && w) {
        var fn = get(scope, w[1]);
        if (typeof fn === 'function') { el.addEventListener(name.slice(2).toLowerCase(), fn); }
        continue;
      }
      el.setAttribute(name, interp(val, scope));
    }
    renderChildren(n.content || n, el, scope, doc);
    dest.appendChild(el);
  }
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state, typeof patch === 'function' ? patch(this.state) : patch);
    if (this.__render) this.__render();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__render) this.__render(); };
  function mount(root, tplEl, Comp) {
    var doc = root.ownerDocument, inst = new Comp({});
    inst.__render = function () {
      var keep = {};
      root.querySelectorAll('input[id]').forEach(function (i) { keep[i.id] = i.value; });
      var frag = doc.createDocumentFragment();
      renderChildren(tplEl.content || tplEl, frag, inst.renderVals(), doc);
      root.replaceChildren(frag);
      Object.keys(keep).forEach(function (id) { var i = doc.getElementById(id); if (i) i.value = keep[id]; });
    };
    inst.__render();
    return inst;
  }
  g.GorilaRuntime = { DCLogic: DCLogic, mount: mount };
})(typeof window !== 'undefined' ? window : globalThis);
