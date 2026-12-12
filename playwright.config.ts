import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir:'tests',testMatch:/.*\.spec\.ts/,timeout:45000,workers:1,
  reporter:'list',outputDir:'test-results/browser',
  use:{baseURL:'http://127.0.0.1:4173',viewport:{width:390,height:844},trace:'retain-on-failure'},
  // Keep the test server isolated on 4173 even when a user preview is running on another port.
  webServer:{command:'yarn preview --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',url:'http://127.0.0.1:4173',reuseExistingServer:false},
  projects:[{name:'chromium',use:{browserName:'chromium'}},
    {name:'webkit',use:{browserName:'webkit',hasTouch:true,isMobile:true}}]
})
