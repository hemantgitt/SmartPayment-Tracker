# Smart Invoice

GST invoicing and payment tracking UI (Next.js + shadcn/ui). Everything runs on in-memory mock data
in `lib/mock-data.ts`; there is no backend yet, so changes reset on a full page reload.

## Scripts

```bash
npm run dev        # start the dev server
npm run build      # production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm test           # unit tests (invoice maths + validation)
```
