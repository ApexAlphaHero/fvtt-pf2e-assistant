# libWrapper `module-priorities` setting format

World setting `lib-wrapper.module-priorities` (type Object, hidden, default `{}`). This is what the Priorities tab of the libWrapper Settings Menu saves.

```json
{
  "prioritized": {
    "module:<id>": { "id": "<id>", "title": "<package title>", "index": 0 },
    "module:<id2>": { "id": "<id2>", "title": "<title2>", "index": 1 }
  },
  "deprioritized": {
    "module:<id3>": { "id": "<id3>", "title": "<title3>", "index": 0 }
  }
}
```

Rules, taken from the source (src/ui/settings.js `load_priorities` and `_updateObject`, and shared/package_info.js):

- The entry key is `<type>:<id>`, where type is `module`, `system` or `world`. Example: `module:monks-active-tiles`. The id must match `^[a-z0-9_-]+$` (case-insensitive). Always use the `<type>:<id>` form: a bare id passes validation but priorities are looked up by `module:<id>` (etc.), so a bare id has no effect.
- Each value needs `id` (string), `title` (string) and `index` (number). Entries missing any of these are ignored, and a console warning is logged.
- `index` 0 is the highest position in its list. Effective priority is `10000 - index` for prioritized entries and `-10000 - index` for deprioritized entries. Packages in neither list get 0; among them, order is first come, first served. If one key is in both lists, the `prioritized` entry wins when loading.
- A package must not appear in both lists. The menu removes it from `deprioritized` if it does.
- Either list may be omitted or `{}`.
- Packages that patch Foundry without libWrapper ("MANUAL") always rank below every libWrapper package, including deprioritized ones.
- Priority is captured when each wrapper registers, during page load. After changing this setting, **reload every client**. The menu itself asks the GM to reload.
- For OVERRIDE wrappers, a higher-priority package takes over another package's existing override (hook `libWrapper.OverrideLost`). Otherwise the newcomer gets `AlreadyOverriddenError`.

Procedure with tools:

1. `get-settings {"module":"lib-wrapper"}`. Take the current `module-priorities` value.
2. Use `list-modules` to get the exact id and title of the package.
3. Merge the new entry into the correct list, and renumber `index` 0..n-1 in the intended order.
4. `set-setting {"module":"lib-wrapper","key":"module-priorities","value":<merged object>,"reason":"Prioritise <title> in libWrapper to resolve conflict with <other>"}`.
5. Tell the GM to reload (F5) on every connected client.
