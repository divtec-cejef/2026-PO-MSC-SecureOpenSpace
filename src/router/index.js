import { createRouter, createWebHistory } from 'vue-router'
import testTuto from '../page/test.vue'

const router = createRouter({
    history: createWebHistory(),

    routes: [
        {
            path: '/testTuto',
            component: testTuto
import test from '../page/test.vue'
import index from '../page/index.vue'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        {
            path: '/',
            component: index
        },
        {
            path: '/test',
            component: test
        }
    ]
})

export default router