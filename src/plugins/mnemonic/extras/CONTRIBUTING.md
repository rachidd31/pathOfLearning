# Contributing to Med Mnemonic

Thank you for your interest in contributing to Med Mnemonic! 🎓🏥

## 📋 Table of Contents
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Standards](#code-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)

## 🚀 Getting Started

1. **Fork the repository**
2. **Clone your fork**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/med_mnemonic.git
   cd med_mnemonic
   ```
3. **Add upstream remote**:
   ```bash
   git remote add upstream https://github.com/rachidd31/med_mnemonic.git
   ```
4. **Install dependencies**:
   ```bash
   npm install
   ```
5. **Set up database**:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

## 🔄 Development Workflow

### Creating a Feature Branch
```bash
# Update your fork
git checkout main
git pull upstream main

# Create feature branch
git checkout -b feature/your-feature-name
```

### Making Changes
1. Make your changes
2. Test thoroughly
3. Commit with clear messages
4. Push to your fork
5. Create a Pull Request

### Keeping Your Fork Updated
```bash
git fetch upstream
git rebase upstream/main
```

## 📏 Code Standards

### TypeScript
- Use TypeScript for all new code
- Define proper types/interfaces
- Avoid `any` unless absolutely necessary
- Use strict mode

### React/Next.js
- Use functional components
- Prefer hooks over class components
- Use `'use client'` only when necessary
- Follow Next.js App Router patterns

### Styling
- Use Tailwind CSS utility classes
- Follow the "Medical Futurism" design system
- Use responsive breakpoints: `sm`, `md`, `lg`, `xl`
- Maintain neobrutalism style (bold borders, drop shadows)

### File Organization
```
app/              # Pages and API routes
components/       # Reusable components
  shared/         # Shared across features
  <feature>/      # Feature-specific
lib/              # Utilities and helpers
prisma/           # Database schema and migrations
public/           # Static assets
```

### Naming Conventions
- **Files**: PascalCase for components (`MyComponent.tsx`)
- **Variables**: camelCase (`myVariable`)
- **Constants**: UPPER_SNAKE_CASE (`MY_CONSTANT`)
- **Types/Interfaces**: PascalCase (`MyInterface`)

## 📝 Commit Guidelines

### Commit Message Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Formatting, missing semicolons, etc.
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `perf`: Performance improvement
- `test`: Adding tests
- `chore`: Updating build tasks, package manager configs, etc.

### Examples
```
feat(flashcards): add swipe gesture support

- Implemented vertical swipe detection
- Added notification feedback
- Updated UI for mobile

Closes #123
```

```
fix(curriculum-selector): prevent race condition on load

Used useRef guard to prevent initial state from overwriting
restored session data.

Fixes #456
```

## 🔍 Pull Request Process

### Before Submitting
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex logic
- [ ] Documentation updated (if needed)
- [ ] No console errors or warnings
- [ ] Tested on mobile and desktop
- [ ] Database migrations work correctly (if applicable)

### PR Template
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How has this been tested?

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] Code follows guidelines
- [ ] Self-reviewed
- [ ] Documentation updated
- [ ] No new warnings
- [ ] Tested on mobile/desktop
```

### Review Process
1. Wait for automated checks to pass
2. Request review from maintainers
3. Address feedback
4. Get approval
5. Maintainers will merge

## 🐛 Reporting Bugs

### Before Reporting
- Check if the issue already exists
- Verify it's reproducible
- Gather relevant information

### Bug Report Template
```markdown
**Describe the bug**
Clear description of what the bug is.

**To Reproduce**
Steps to reproduce:
1. Go to '...'
2. Click on '...'
3. See error

**Expected behavior**
What you expected to happen.

**Screenshots**
If applicable, add screenshots.

**Environment**
- OS: [e.g., Windows 11]
- Browser: [e.g., Chrome 120]
- Version: [e.g., 1.0.0]

**Additional context**
Any other relevant information.
```

## 💡 Requesting Features

### Feature Request Template
```markdown
**Is your feature request related to a problem?**
Clear description of the problem.

**Describe the solution**
How you'd like it to work.

**Describe alternatives**
Other solutions you've considered.

**Additional context**
Mockups, examples, etc.
```

## 📚 Documentation

### When to Update Docs
- Adding new features
- Changing existing features
- Fixing important bugs
- Updating dependencies

### Documentation Locations
- `README.md` - Project overview
- `docs/PROJECT_CONTEXT.md` - Architecture & context
- `docs/DEVELOPMENT.md` - Development guide
- `docs/FEATURES.md` - Feature documentation
- `CONTRIBUTING.md` - This file

## 🎨 Design Guidelines

### Medical Futurism Style
- Bold, black borders (4px)
- Drop shadows: `shadow-[8px_8px_0px_#000]`
- Rounded corners: `rounded-[32px]` for cards
- High contrast colors
- Clean, sans-serif typography

### Responsive Design
- Mobile-first approach
- Test on various screen sizes
- Use Tailwind responsive classes
- Support touch gestures

## ❓ Questions?

- Open a GitHub issue for technical questions
- Check `docs/` folder for detailed guides
- Review existing code for examples

## 🙏 Thank You!

Your contributions help make medical education better for UIASS students!

---

**Happy Contributing! 🛡️✨**
