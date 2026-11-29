<script lang="ts">
  import { Monitor, Sparkles } from '@lucide/svelte'
  import { Card } from '#lib/components/ui/card'
</script>

<section class="page-section settings-page">
  <header class="page-heading"><p class="eyebrow">Make MediaJack yours</p><h1>Settings</h1><p class="page-description">A few useful things for your local library.</p></header>
  <section class="settings-group">
    <p class="sidebar-label">Storage & privacy</p>
    <Card class="setting-row flex-row"><span class="setting-icon"><Monitor size={18} /></span><span><strong>On-device library</strong><small>Desktop data is stored in SQLite; browser preview data stays in browser storage.</small></span><span class="setting-value">Local only</span></Card>
    <Card class="setting-row flex-row"><span class="setting-icon"><Sparkles size={18} /></span><span><strong>Privacy</strong><small>No account, analytics, or library uploads. Provider lookups are not connected.</small></span><span class="setting-value">Private</span></Card>
  </section>
  <section class="settings-group">
    <p class="sidebar-label">Planned settings</p>
    <Card class="setting-row flex-row"><span class="setting-icon"><Sparkles size={18} /></span><span><strong>Rating scale and theme</strong><small>Ratings use a 0–100 scale internally. Display-scale and theme controls are not implemented yet.</small></span><span class="setting-value">Coming later</span></Card>
    <Card class="setting-row flex-row"><span class="setting-icon"><Monitor size={18} /></span><span><strong>Backups and export</strong><small>Automatic backups and versioned export/restore are still on the MVP backlog.</small></span><span class="setting-value">Coming later</span></Card>
  </section>
  <section class="settings-group">
    <p class="sidebar-label">About</p>
    <Card class="setting-row flex-row"><span class="setting-icon brand-mini">J</span><span><strong>MediaJack</strong><small>Jack of all trades · Version 0.1.0</small></span><span class="setting-value">MVP</span></Card>
  </section>
</section>
