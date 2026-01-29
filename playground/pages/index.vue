<script setup lang="ts">
const { t, locale, locales, setLocale } = useI18n()

const availableLocales = computed(() => {
  return locales.value.filter((l: any) => l.code !== locale.value)
})
</script>

<template>
  <div class="container">
    <header>
      <nav>
        <a href="/">{{ t('nav.home') }}</a>
        <a href="/about">{{ t('nav.about') }}</a>
        <a href="/contact">{{ t('nav.contact') }}</a>
      </nav>
      <div class="locale-switcher">
        <button
          v-for="loc in availableLocales"
          :key="loc.code"
          @click="setLocale(loc.code)"
        >
          {{ loc.name }}
        </button>
      </div>
    </header>

    <main>
      <section class="hero">
        <h1>{{ t('hero.title') }}</h1>
        <p class="subtitle">{{ t('hero.subtitle') }}</p>
        <div class="cta-buttons">
          <button class="primary">{{ t('hero.cta') }}</button>
          <button class="secondary">{{ t('hero.learnMore') }}</button>
        </div>
      </section>

      <section class="features">
        <h2>{{ t('features.title') }}</h2>
        <div class="feature-grid">
          <div class="feature">
            <h3>{{ t('features.fast.title') }}</h3>
            <p>{{ t('features.fast.description') }}</p>
          </div>
          <div class="feature">
            <h3>{{ t('features.secure.title') }}</h3>
            <p>{{ t('features.secure.description') }}</p>
          </div>
          <div class="feature">
            <h3>{{ t('features.simple.title') }}</h3>
            <p>{{ t('features.simple.description') }}</p>
          </div>
        </div>
      </section>

      <section class="pricing">
        <h2>{{ t('pricing.title') }}</h2>
        <p>{{ t('pricing.subtitle') }}</p>
      </section>
    </main>

    <footer>
      <p>{{ t('footer.copyright') }}</p>
    </footer>
  </div>
</template>

<style scoped>
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-bottom: 1px solid #eee;
}

nav {
  display: flex;
  gap: 20px;
}

nav a {
  text-decoration: none;
  color: #333;
}

nav a:hover {
  color: #3b82f6;
}

.locale-switcher {
  display: flex;
  gap: 8px;
}

.locale-switcher button {
  padding: 8px 16px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: white;
  cursor: pointer;
}

.locale-switcher button:hover {
  border-color: #3b82f6;
  color: #3b82f6;
}

.hero {
  text-align: center;
  padding: 80px 0;
}

.hero h1 {
  font-size: 3rem;
  margin-bottom: 16px;
  color: #1e1e2e;
}

.hero .subtitle {
  font-size: 1.25rem;
  color: #666;
  margin-bottom: 32px;
}

.cta-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
}

.cta-buttons button {
  padding: 12px 24px;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
}

.cta-buttons .primary {
  background: #3b82f6;
  color: white;
  border: none;
}

.cta-buttons .secondary {
  background: white;
  color: #333;
  border: 1px solid #ddd;
}

.features {
  padding: 60px 0;
}

.features h2 {
  text-align: center;
  margin-bottom: 40px;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 30px;
}

.feature {
  padding: 24px;
  border: 1px solid #eee;
  border-radius: 8px;
}

.feature h3 {
  margin-bottom: 12px;
  color: #3b82f6;
}

.pricing {
  text-align: center;
  padding: 60px 0;
  background: #f8f9fa;
  margin: 0 -20px;
  padding-left: 20px;
  padding-right: 20px;
}

footer {
  text-align: center;
  padding: 40px 0;
  color: #666;
  border-top: 1px solid #eee;
}
</style>
