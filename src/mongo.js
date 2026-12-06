/* ================= Mini MongoDB engine (for practice) =================
   Supports find(filter, projection).sort().limit().skip(), countDocuments, aggregate with
   $match $group $sort $limit $skip $project $addFields $unwind $lookup $count. */
const MiniMongo = (function () {
  function isObj(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function deepEq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function cmp(a, b) {
    if (a === b) return 0;
    if (a === undefined || a === null) return (b === undefined || b === null) ? 0 : -1;
    if (b === undefined || b === null) return 1;
    if (typeof a === "number" && typeof b === "number") return a < b ? -1 : 1;
    const sa = typeof a === "object" ? JSON.stringify(a) : String(a), sb = typeof b === "object" ? JSON.stringify(b) : String(b);
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }
  function sameType(a, b) { return (typeof a === "number") === (typeof b === "number"); }
  // all candidate values at a dotted path (arrays expanded, like MongoDB)
  function resolve(doc, path) {
    const parts = path.split(".");
    let cur = [doc];
    for (let i = 0; i < parts.length; i++) {
      const next = [];
      cur.forEach(function (v) {
        if (Array.isArray(v)) {
          if (/^\d+$/.test(parts[i])) { next.push(v[Number(parts[i])]); return; }
          v.forEach(function (e) { if (isObj(e)) next.push(e[parts[i]]); });
        } else if (isObj(v)) next.push(v[parts[i]]);
      });
      cur = next;
    }
    const out = [];
    cur.forEach(function (v) { if (Array.isArray(v)) { v.forEach(function (e) { out.push(e); }); out.push(v); } else out.push(v); });
    return out;
  }
  function getRaw(doc, path) {
    const parts = path.split(".");
    let cur = doc;
    for (let i = 0; i < parts.length; i++) { if (cur == null) return undefined; cur = cur[parts[i]]; }
    return cur;
  }
  function applyOp(op, arg, vals, rawVal) {
    switch (op) {
      case "$eq": return vals.some(function (v) { return deepEq(v, arg); }) || (arg === null && vals.length === 0);
      case "$ne": return !applyOp("$eq", arg, vals, rawVal);
      case "$gt": return vals.some(function (v) { return v != null && sameType(v, arg) && cmp(v, arg) > 0; });
      case "$gte": return vals.some(function (v) { return v != null && sameType(v, arg) && cmp(v, arg) >= 0; });
      case "$lt": return vals.some(function (v) { return v != null && sameType(v, arg) && cmp(v, arg) < 0; });
      case "$lte": return vals.some(function (v) { return v != null && sameType(v, arg) && cmp(v, arg) <= 0; });
      case "$in": if (!Array.isArray(arg)) throw new Error("$in needs an array"); return arg.some(function (a) { return applyOp("$eq", a, vals, rawVal); });
      case "$nin": return !applyOp("$in", arg, vals, rawVal);
      case "$exists": return (rawVal !== undefined) === !!arg;
      case "$size": return Array.isArray(rawVal) && rawVal.length === arg;
      case "$regex": { const re = arg instanceof RegExp ? arg : new RegExp(arg); return vals.some(function (v) { return typeof v === "string" && re.test(v); }); }
      case "$elemMatch":
        if (!Array.isArray(rawVal)) return false;
        return rawVal.some(function (e) {
          if (isObj(e) && !Object.keys(arg).every(function (k) { return k[0] === "$"; })) return matches(e, arg);
          return Object.keys(arg).every(function (k) { return applyOp(k, arg[k], [e], e); });
        });
      case "$not": return !condMatches(arg, vals, rawVal);
      default: throw new Error("Operator " + op + " isn't supported in this practice engine");
    }
  }
  function condMatches(cond, vals, rawVal) {
    if (cond instanceof RegExp) return applyOp("$regex", cond, vals, rawVal);
    if (isObj(cond) && Object.keys(cond).length && Object.keys(cond).every(function (k) { return k[0] === "$"; }))
      return Object.keys(cond).every(function (op) { return applyOp(op, cond[op], vals, rawVal); });
    return applyOp("$eq", cond, vals, rawVal);
  }
  function matches(doc, filter) {
    if (!filter) return true;
    return Object.keys(filter).every(function (k) {
      const c = filter[k];
      if (k === "$and") return c.every(function (f) { return matches(doc, f); });
      if (k === "$or") return c.some(function (f) { return matches(doc, f); });
      if (k === "$nor") return !c.some(function (f) { return matches(doc, f); });
      if (k[0] === "$") throw new Error("Top-level " + k + " isn't supported here");
      return condMatches(c, resolve(doc, k), getRaw(doc, k));
    });
  }
  function setPath(obj, path, val) {
    const parts = path.split("."); let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) { if (!isObj(cur[parts[i]])) cur[parts[i]] = {}; cur = cur[parts[i]]; }
    cur[parts[parts.length - 1]] = val;
  }
  function project(doc, proj) {
    if (!proj || !Object.keys(proj).length) return clone(doc);
    const keys = Object.keys(proj).filter(function (k) { return k !== "_id"; });
    const inclusive = keys.some(function (k) { return proj[k] === 1 || proj[k] === true || typeof proj[k] === "string" || isObj(proj[k]); });
    let out;
    if (inclusive) {
      out = {};
      if (proj._id !== 0 && proj._id !== false && doc._id !== undefined) out._id = doc._id;
      keys.forEach(function (k) {
        const v = proj[k];
        if (v === 0 || v === false) return;
        if (v === 1 || v === true) { const raw = getRaw(doc, k); if (raw !== undefined) setPath(out, k, clone(raw)); }
        else setPath(out, k, evalExpr(v, doc));
      });
    } else {
      out = clone(doc);
      Object.keys(proj).forEach(function (k) {
        if (proj[k] === 0 || proj[k] === false) {
          const parts = k.split("."); let cur = out;
          for (let i = 0; i < parts.length - 1 && cur; i++) cur = cur[parts[i]];
          if (cur) delete cur[parts[parts.length - 1]];
        }
      });
    }
    return out;
  }
  function evalExpr(e, doc) {
    if (typeof e === "string" && e[0] === "$") return clone(getRaw(doc, e.slice(1)));
    if (Array.isArray(e)) return e.map(function (x) { return evalExpr(x, doc); });
    if (isObj(e)) {
      const ks = Object.keys(e);
      if (ks.length === 1 && ks[0][0] === "$") {
        const op = ks[0], a = e[op];
        const args = Array.isArray(a) ? a.map(function (x) { return evalExpr(x, doc); }) : [evalExpr(a, doc)];
        switch (op) {
          case "$add": return args.reduce(function (s, x) { return s + (Number(x) || 0); }, 0);
          case "$subtract": return args[0] - args[1];
          case "$multiply": return args.reduce(function (s, x) { return s * x; }, 1);
          case "$divide": return args[1] ? args[0] / args[1] : null;
          case "$round": return Math.round(args[0] * Math.pow(10, args[1] || 0)) / Math.pow(10, args[1] || 0);
          case "$concat": return args.join("");
          case "$size": return Array.isArray(args[0]) ? args[0].length : 0;
          case "$toUpper": return String(args[0]).toUpperCase();
          case "$substr": return String(args[0]).substr(args[1], args[2]);
          case "$year": return Number(String(args[0]).slice(0, 4));
          case "$month": return Number(String(args[0]).slice(5, 7));
          case "$eq": return deepEq(args[0], args[1]);
          case "$gt": return cmp(args[0], args[1]) > 0;
          case "$cond": { const c = Array.isArray(a) ? args : [evalExpr(a.if, doc), evalExpr(a.then, doc), evalExpr(a["else"], doc)]; return c[0] ? c[1] : c[2]; }
          default: throw new Error("Expression " + op + " isn't supported in this practice engine");
        }
      }
      const o = {}; ks.forEach(function (k) { o[k] = evalExpr(e[k], doc); }); return o;
    }
    return e;
  }
  function sortDocs(docs, spec) {
    const ks = Object.keys(spec);
    return docs.slice().sort(function (a, b) {
      for (let i = 0; i < ks.length; i++) { const c = cmp(getRaw(a, ks[i]), getRaw(b, ks[i])); if (c) return c * (spec[ks[i]] < 0 ? -1 : 1); }
      return 0;
    });
  }
  function group(docs, spec) {
    const map = new Map();
    docs.forEach(function (d) {
      const key = evalExpr(spec._id === undefined ? null : spec._id, d);
      const k = JSON.stringify(key === undefined ? null : key);
      if (!map.has(k)) map.set(k, { _id: key === undefined ? null : key, __docs: [] });
      map.get(k).__docs.push(d);
    });
    const out = [];
    map.forEach(function (g) {
      const o = { _id: g._id };
      Object.keys(spec).forEach(function (f) {
        if (f === "_id") return;
        const acc = spec[f], op = Object.keys(acc)[0], ex = acc[op];
        const vals = g.__docs.map(function (d) { return evalExpr(ex, d); });
        const nums = vals.filter(function (v) { return typeof v === "number"; });
        switch (op) {
          case "$sum": o[f] = nums.reduce(function (s, x) { return s + x; }, 0); break;
          case "$avg": o[f] = nums.length ? nums.reduce(function (s, x) { return s + x; }, 0) / nums.length : null; break;
          case "$min": o[f] = vals.filter(function (v) { return v != null; }).sort(cmp)[0]; break;
          case "$max": o[f] = vals.filter(function (v) { return v != null; }).sort(cmp).pop(); break;
          case "$push": o[f] = vals; break;
          case "$addToSet": o[f] = vals.filter(function (v, i) { return vals.findIndex(function (w) { return deepEq(w, v); }) === i; }); break;
          case "$first": o[f] = vals[0]; break;
          case "$last": o[f] = vals[vals.length - 1]; break;
          case "$count": o[f] = vals.length; break;
          default: throw new Error("Accumulator " + op + " isn't supported in this practice engine");
        }
      });
      out.push(o);
    });
    return out;
  }
  function aggregate(db, docs, stages) {
    if (!Array.isArray(stages)) throw new Error("aggregate() needs an array of stages: aggregate([ ... ])");
    let cur = docs.map(clone);
    stages.forEach(function (st) {
      const op = Object.keys(st)[0], a = st[op];
      switch (op) {
        case "$match": cur = cur.filter(function (d) { return matches(d, a); }); break;
        case "$group": cur = group(cur, a); break;
        case "$sort": cur = sortDocs(cur, a); break;
        case "$limit": cur = cur.slice(0, a); break;
        case "$skip": cur = cur.slice(a); break;
        case "$project": cur = cur.map(function (d) { return project(d, a); }); break;
        case "$addFields": case "$set": cur = cur.map(function (d) { const o = clone(d); Object.keys(a).forEach(function (k) { setPath(o, k, evalExpr(a[k], d)); }); return o; }); break;
        case "$count": cur = [{ [a]: cur.length }]; break;
        case "$unwind": {
          const path = (typeof a === "string" ? a : a.path).slice(1);
          const keep = isObj(a) && a.preserveNullAndEmptyArrays;
          const nx = [];
          cur.forEach(function (d) {
            const arr = getRaw(d, path);
            if (Array.isArray(arr) && arr.length) arr.forEach(function (e) { const o = clone(d); setPath(o, path, clone(e)); nx.push(o); });
            else if (keep) nx.push(d);
          });
          cur = nx; break;
        }
        case "$lookup": {
          const other = db[a.from];
          if (!other) throw new Error("No collection named " + a.from);
          cur = cur.map(function (d) {
            const lv = getRaw(d, a.localField);
            const o = clone(d);
            o[a.as] = other.filter(function (x) { const fv = getRaw(x, a.foreignField); return Array.isArray(lv) ? lv.some(function (v) { return deepEq(v, fv); }) : deepEq(fv, lv); }).map(clone);
            return o;
          });
          break;
        }
        default: throw new Error("Stage " + op + " isn't supported in this practice engine");
      }
    });
    return cur;
  }
  function Cursor(docs) { this.docs = docs; }
  Cursor.prototype.sort = function (s) { this.docs = sortDocs(this.docs, s); return this; };
  Cursor.prototype.limit = function (n) { this.docs = this.docs.slice(0, n); return this; };
  Cursor.prototype.skip = function (n) { this.docs = this.docs.slice(n); return this; };
  Cursor.prototype.count = function () { return this.docs.length; };
  Cursor.prototype.toArray = function () { return this.docs; };
  function unsetPath(obj, path) {
    const parts = path.split("."); let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) { if (!isObj(cur[parts[i]])) return; cur = cur[parts[i]]; }
    delete cur[parts[parts.length - 1]];
  }
  function applyUpdate(doc, upd) {
    const ops = Object.keys(upd);
    if (!ops.length || !ops.every(function (k) { return k[0] === "$"; })) throw new Error("Updates need operators like { $set: { … } }. Without them you would replace the whole document.");
    ops.forEach(function (op) {
      const a = upd[op];
      Object.keys(a).forEach(function (path) {
        const v = a[path], cur = getRaw(doc, path);
        switch (op) {
          case "$set": setPath(doc, path, clone(v)); break;
          case "$unset": unsetPath(doc, path); break;
          case "$inc": setPath(doc, path, (Number(cur) || 0) + v); break;
          case "$push": case "$addToSet": {
            const arr = Array.isArray(cur) ? cur : [];
            const items = isObj(v) && v.$each ? v.$each : [v];
            items.forEach(function (it) { if (op === "$push" || !arr.some(function (x) { return deepEq(x, it); })) arr.push(clone(it)); });
            let res = arr;
            if (isObj(v) && v.$sort) res = isObj(v.$sort) ? sortDocs(res, v.$sort) : res.slice().sort(function (x, y) { return cmp(x, y) * v.$sort; });
            if (isObj(v) && typeof v.$slice === "number") res = v.$slice < 0 ? res.slice(v.$slice) : res.slice(0, v.$slice);
            setPath(doc, path, res); break;
          }
          case "$pull": {
            if (!Array.isArray(cur)) break;
            setPath(doc, path, cur.filter(function (e) {
              if (isObj(v)) {
                const opOnly = Object.keys(v).every(function (k) { return k[0] === "$"; });
                return !(opOnly ? condMatches(v, [e], e) : (isObj(e) && matches(e, v)));
              }
              return !deepEq(e, v);
            })); break;
          }
          default: throw new Error("Update operator " + op + " isn't supported in this practice engine");
        }
      });
    });
  }
  function makeDb(data, writable) {
    const db = {};
    const ro = function () { throw new Error("This challenge is read-only: practise with find() and aggregate()"); };
    Object.keys(data).forEach(function (name) {
      const coll = data[name];
      const nextId = function () { return coll.reduce(function (m, d) { return typeof d._id === "number" && d._id > m ? d._id : m; }, 0) + 1; };
      const upd = function (many) {
        return function (f, u, opts) {
          const hits = coll.filter(function (d) { return matches(d, f || {}); });
          const targets = many ? hits : hits.slice(0, 1);
          targets.forEach(function (d) { applyUpdate(d, u); });
          if (!targets.length && opts && opts.upsert) {
            const d = {}; Object.keys(f || {}).forEach(function (k) { if (k[0] !== "$" && !isObj(f[k])) setPath(d, k, clone(f[k])); });
            if (d._id === undefined) d._id = nextId();
            applyUpdate(d, u); coll.push(d);
            return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedId: d._id };
          }
          return { acknowledged: true, matchedCount: targets.length, modifiedCount: targets.length };
        };
      };
      const del = function (many) {
        return function (f) {
          let n = 0;
          for (let i = coll.length - 1; i >= 0; i--) {
            if (matches(coll[i], f || {})) { if (!many && n) break; coll.splice(i, 1); n++; if (!many) break; }
          }
          return { acknowledged: true, deletedCount: n };
        };
      };
      db[name] = {
        find: function (f, p) { return new Cursor(coll.filter(function (d) { return matches(d, f || {}); }).map(function (d) { return project(d, p); })); },
        findOne: function (f, p) { const d = coll.find(function (x) { return matches(x, f || {}); }); return d ? project(d, p) : null; },
        countDocuments: function (f) { return coll.filter(function (d) { return matches(d, f || {}); }).length; },
        aggregate: function (stages) { return aggregate(data, coll, stages); },
        insertOne: writable ? function (d) { const c = clone(d); if (c._id === undefined) c._id = nextId(); coll.push(c); return { acknowledged: true, insertedId: c._id }; } : ro,
        insertMany: writable ? function (arr) { const ids = arr.map(function (d) { const c = clone(d); if (c._id === undefined) c._id = nextId(); coll.push(c); return c._id; }); return { acknowledged: true, insertedIds: ids }; } : ro,
        updateOne: writable ? upd(false) : ro, updateMany: writable ? upd(true) : ro,
        deleteOne: writable ? del(false) : ro, deleteMany: writable ? del(true) : ro
      };
    });
    return db;
  }
  function run(code, data) {
    const db = makeDb(data, false);
    const src = String(code).trim().replace(/;\s*$/, "");
    if (!/^db\.[A-Za-z_]+\.(find|findOne|countDocuments|aggregate)\s*\(/.test(src)) throw new Error("Start your query with db.<collection>.find(...) or db.<collection>.aggregate([...])");
    // eslint-disable-next-line no-new-func
    const out = new Function("db", "ISODate", "return (" + src + ");")(db, function (s) { return String(s).slice(0, 10); });
    if (out instanceof Cursor) return out.docs;
    return out;
  }
  // Runs write statements on a private copy of the data, then runs `check` (a read query) on that copy.
  function runWrite(code, check, data) {
    const copy = clone(data);
    const db = makeDb(copy, true);
    const src = String(code).trim();
    if (!/^db\./.test(src)) throw new Error("Start with db.<collection>.insertOne(...), updateOne(...), deleteMany(...) and so on");
    // eslint-disable-next-line no-new-func
    const ret = new Function("db", "ISODate", '"use strict"; return [' + src.split(/;\s*\n|;\s*$/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return "(" + x + ")"; }).join(",") + "];")(db, function (s) { return String(s).slice(0, 10); });
    const after = run(check, copy);
    return { ret: ret.map(function (r) { return r instanceof Cursor ? r.docs : r; }), after: after };
  }
  return { run: run, runWrite: runWrite, matches: matches, aggregate: aggregate };
})();
if (typeof module !== "undefined") module.exports = MiniMongo;
