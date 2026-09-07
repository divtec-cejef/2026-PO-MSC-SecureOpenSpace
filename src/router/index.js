import { createRouter, createWebHistory } from 'vue-router'
import index from '../page/index.vue'
import TestTuto from '../page/testTuto.vue'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: index
        },
        {
            path: '/TestTuto',
            component: TestTuto
        },
    ]
})

export default router