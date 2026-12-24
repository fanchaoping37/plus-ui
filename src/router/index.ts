import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
/* Layout */
import Layout from '@/layout/index.vue';

/**
 * Note: 路由配置项
 *
 * hidden: true                     // 当设置 true 的时候该路由不会再侧边栏出现 如401，login等页面，或者如一些编辑页面/edit/1
 * alwaysShow: true                 // 当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式--如组件页面
 *                                  // 只有一个时，会将那个子路由当做根路由显示在侧边栏--如引导页面
 *                                  // 若你想不管路由下面的 children 声明的个数都显示你的根路由
 *                                  // 你可以设置 alwaysShow: true，这样它就会忽略之前定义的规则，一直显示根路由
 * redirect: noRedirect             // 当设置 noRedirect 的时候该路由在面包屑导航中不可被点击
 * name:'router-name'               // 设定路由的名字，一定要填写不然使用<keep-alive>时会出现各种问题
 * query: '{"id": 1, "name": "ry"}' // 访问路由的默认传递参数
 * roles: ['admin', 'common']       // 访问路由的角色权限
 * permissions: ['a:a:a', 'b:b:b']  // 访问路由的菜单权限
 * meta : {
    noCache: true                   // 如果设置为true，则不会被 <keep-alive> 缓存(默认 false)
    title: 'title'                  // 设置该路由在侧边栏和面包屑中展示的名字
    icon: 'svg-name'                // 设置该路由的图标，对应路径src/assets/icons/svg
    breadcrumb: false               // 如果设置为false，则不会在breadcrumb面包屑中显示
    activeMenu: '/system/user'      // 当路由设置了该属性，则会高亮相对应的侧边栏。
  }
 */

// 公共路由
export const constantRoutes: RouteRecordRaw[] = [
  {
    path: '/redirect',
    component: Layout,
    hidden: true,
    children: [
      {
        path: '/redirect/:path(.*)',
        component: () => import('@/views/redirect/index.vue')
      }
    ]
  },
  {
    path: '/social-callback',
    hidden: true,
    component: () => import('@/layout/components/SocialCallback/index.vue')
  },
  {
    path: '/login',
    component: () => import('@/views/login.vue'),
    hidden: true
  },
  {
    path: '/register',
    component: () => import('@/views/register.vue'),
    hidden: true
  },
  {
    path: '/portal/web/:index/logout',
    component: () => import('@/views/portal/web/index.vue'),
    hidden: true,
    name: 'PortalWebTerminalLogout',
    meta: { title: '网络下线', noCache: true }
  },
  {
    path: '/portal/web/:index',
    component: () => import('@/views/portal/web/index.vue'),
    hidden: true,
    name: 'PortalWebTerminal',
    meta: { title: '网络认证', noCache: true }
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/error/404.vue'),
    hidden: true
  },
  {
    path: '/401',
    component: () => import('@/views/error/401.vue'),
    hidden: true
  },
  {
    path: '',
    component: Layout,
    redirect: '/index',
    children: [
      {
        path: '/index',
        component: () => import('@/views/index.vue'),
        name: 'Index',
        meta: { title: '首页', icon: 'dashboard', affix: true }
      }
    ]
  },
  {
    path: '/user',
    component: Layout,
    hidden: true,
    redirect: 'noredirect',
    children: [
      {
        path: 'profile',
        component: () => import('@/views/system/user/profile/index.vue'),
        name: 'Profile',
        meta: { title: '个人中心', icon: 'user' }
      }
    ]
  }
];

// 动态路由，基于用户权限动态去加载
export const dynamicRoutes: RouteRecordRaw[] = [
  {
    path: '/aaa',
    component: Layout,
    name: 'AaaManagement',
    meta: { title: 'AAA 认证管理', icon: 'monitor' },
    children: [
      { path: 'users', component: () => import('@/views/aaa/users/index.vue'), name: 'AaaUsers', permissions: ['aaa:user:list'], meta: { title: 'AAA 用户', icon: 'user' } },
      { path: 'tenants', component: () => import('@/views/aaa/tenants/index.vue'), name: 'AaaTenants', roles: ['superadmin'], meta: { title: '租户管理', icon: 'office-building' } },
      { path: 'nas', component: () => import('@/views/aaa/nas/index.vue'), name: 'AaaNas', permissions: ['aaa:nas:list'], meta: { title: 'NAS 设备', icon: 'monitor' } },
      { path: 'sessions', component: () => import('@/views/aaa/sessions/index.vue'), name: 'AaaSessions', permissions: ['aaa:session:list', 'aaa:accounting:event:list', 'aaa:accounting:usage:list'], meta: { title: '会话与计费', icon: 'data-analysis' } },
      { path: 'policy', component: () => import('@/views/aaa/policy/index.vue'), name: 'AaaPolicy', permissions: ['aaa:group:list', 'aaa:tag:list', 'aaa:device:list'], meta: { title: '用户组与策略', icon: 'tree-table' } },
      { path: 'authentication', component: () => import('@/views/aaa/authentication/index.vue'), name: 'AaaAuthentication', permissions: ['aaa:auth-provider:list', 'aaa:auth-policy:list'], meta: { title: '认证 Provider / 策略', icon: 'setting' } },
      { path: 'upstream', component: () => import('@/views/aaa/upstream/index.vue'), name: 'AaaUpstream', permissions: ['aaa:provider:secret:manage', 'aaa:upstream-dac:list'], meta: { title: '上游 RADIUS', icon: 'connection' } },
      { path: 'audit', component: () => import('@/views/aaa/audit/index.vue'), name: 'AaaAudit', permissions: ['aaa:audit:nas:list', 'aaa:audit:credential:list', 'aaa:audit:auth-config:list', 'aaa:coa-task-review:list', 'aaa:dynamic-auth-review:list', 'aaa:dynamic-auth-batch-review:list', 'aaa:accounting-delivery-review:list'], meta: { title: '安全审计与复核', icon: 'document' } }
    ]
  },
  {
    path: '/portal',
    component: Layout,
    name: 'PortalManagement',
    meta: { title: 'Portal 管理', icon: 'monitor' },
    children: [
      {
        path: 'nas',
        component: () => import('@/views/portal/nas/index.vue'),
        name: 'PortalNasManagement',
        permissions: ['portal:nas:list'],
        meta: { title: 'Portal NAS 管理', icon: 'connection' }
      }
    ]
  }
];

/**
 * 创建路由
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_APP_CONTEXT_PATH),
  routes: constantRoutes,
  // 刷新时，滚动条位置还原
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    return { top: 0 };
  }
});

export default router;
