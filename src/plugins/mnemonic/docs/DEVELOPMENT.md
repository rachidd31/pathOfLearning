# Development Guide

## 🛠️ Setup

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Git

### Initial Setup
```bash
# Clone the repository
git clone https://github.com/rachidd31/med_mnemonic.git
cd med_mnemonic

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local

# Initialize database
npx prisma db push
npx prisma db seed

# Start development server
npm run dev
```

## 📁 Key Files & Their Purpose

### Configuration
- `.env.local` - Environment variables (DATABASE_URL, etc.)
- `next.config.ts` - Next.js configuration
- `tailwind.config.ts` - Tailwind CSS customization
- `tsconfig.json` - TypeScript configuration

### Database
- `prisma/schema.prisma` - Database schema definition
- `prisma/seed.ts` - Database seeding script
- `lib/prisma.ts` - Prisma client singleton

### Core Components
- `components/shared/CurriculumSelector.tsx` - Hierarchy navigation
- `components/search/UltimateSearch.tsx` - Search interface
- `components/dashboard/GameModesGrid.tsx` - Study mode launcher

## 🎯 Common Development Tasks

### Adding a New Study Mode

1. **Create the page**:
```bash
mkdir app/my-mode
touch app/my-mode/page.tsx
```

2. **Implement the mode**:
```tsx
'use client';

import { use } from 'react';
import Link from 'next/link';

export default function MyModePage({ searchParams }: { searchParams: Promise<any> }) {
    const params = use(searchParams);
    
    return (
        <div className="min-h-screen bg-[#F8FAFC] p-8">
            <Link href={params.facultyId ? `/mnemonic/dashboard/${params.facultyId}` : "/mnemonic/dashboard"}>
                ← Dashboard
            </Link>
            {/* Your mode UI */}
        </div>
    );
}
```

3. **Add to GameModesGrid**:
```tsx
// components/dashboard/GameModesGrid.tsx
{
    title: "My Mode",
    desc: "Description of what this mode does.",
    icon: "🎮",
    tag: "New",
    href: "/my-mode",
    color: "group-hover:text-purple-600"
}
```

### Adding a New API Route

```typescript
// app/api/my-endpoint/route.ts
import { NextResponse } from 'next/server';
import prisma from '@/plugins/mnemonic/lib/prisma';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    const data = await prisma.myModel.findMany({
        where: id ? { id } : {}
    });
    
    return NextResponse.json(data);
}
```

### Adding a Database Model

1. **Update schema**:
```prisma
// prisma/schema.prisma
model MyModel {
    id        String   @id @default(cuid())
    name      String
    createdAt DateTime @default(now())
}
```

2. **Create migration**:
```bash
npx prisma migrate dev --name add_my_model
```

3. **Update seed** (if needed):
```typescript
// prisma/seed.ts
const myData = await prisma.myModel.create({
    data: { name: "Example" }
});
```

### Using localStorage for Session Persistence

```typescript
// Save
localStorage.setItem('my_key', JSON.stringify({
    data: value,
    timestamp: new Date().toISOString()
}));

// Load with restoration guard
const isRestored = useRef(false);

useEffect(() => {
    const saved = localStorage.getItem('my_key');
    if (saved) {
        const parsed = JSON.parse(saved);
        setMyState(parsed.data);
    }
    isRestored.current = true;
}, []);

// Only persist after restoration
useEffect(() => {
    if (!isRestored.current) return;
    // Save logic
}, [myState]);
```

## 🎨 Styling Guidelines

### Component Structure
```tsx
<div className="bg-white border-4 border-black rounded-[32px] p-6 shadow-[8px_8px_0px_#000]">
    <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter mb-4">
        Title
    </h2>
    <p className="text-slate-600 font-bold">
        Content
    </p>
</div>
```

### Responsive Design
```tsx
className="text-sm md:text-base lg:text-lg" // Text
className="p-4 md:p-6 lg:p-8"               // Padding
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" // Grid
```

### Interactive States
```tsx
className="hover:bg-slate-100 active:scale-95 transition-all duration-300"
className="disabled:opacity-50 disabled:cursor-not-allowed"
```

## 🐛 Debugging Tips

### Prisma Issues
```bash
# Reset database
npx prisma migrate reset

# Regenerate client
npx prisma generate

# View data
npx prisma studio
```

### localStorage Issues
```javascript
// Clear all
localStorage.clear();

// Or specific key
localStorage.removeItem('med_mnemonic_session_v1');
```

### Next.js Cache
```bash
# Clear .next cache
rm -rf .next

# Restart dev server
npm run dev
```

## 🧪 Testing

### Manual Testing Checklist
- [ ] Test on mobile (responsive design)
- [ ] Test on desktop (full layout)
- [ ] Test session persistence (reload page)
- [ ] Test navigation (all back links work)
- [ ] Test search (text + filters)
- [ ] Test gestures (swipe on mobile)

### Browser Testing
- Chrome/Edge (primary)
- Safari (iOS compatibility)
- Firefox (standards compliance)

## 📊 Performance

### Optimization Tips
- Use `use client` only when necessary
- Debounce search inputs (300ms)
- Lazy load heavy components
- Use `React.memo` for expensive renders
- Limit database queries (`take`, pagination)

### Monitoring
```typescript
// Log render performance
useEffect(() => {
    console.time('ComponentRender');
    return () => console.timeEnd('ComponentRender');
}, []);
```

## 🚀 Deployment

### Production Build
```bash
npm run build
npm run start
```

### Environment Variables
```bash
DATABASE_URL="file:./dev.db"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

## 📚 Resources

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Tailwind Docs](https://tailwindcss.com/docs)
- [React Hooks](https://react.dev/reference/react)

## 🆘 Common Errors & Solutions

### "Cannot find module 'prisma'"
```bash
npx prisma generate
```

### "Database schema is not in sync"
```bash
npx prisma db push
```

### "localStorage is not defined"
- Ensure component is client-side (`'use client'`)
- Check if code runs on server (use `typeof window !== 'undefined'`)

### "Hydration mismatch"
- Avoid rendering different content on server vs client
- Use `useEffect` for client-only state
- Use `suppressHydrationWarning` sparingly

---

**Happy Coding! 🛡️✨**
