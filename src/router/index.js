import { createRouter, createWebHistory } from 'vue-router'
import testTuto from '../page/test.vue'

const router = createRouter({
    history: createWebHistory(),

    routes: [
        {
            path: '/testTuto',
            component: testTuto
        }
    ]
})

export default router