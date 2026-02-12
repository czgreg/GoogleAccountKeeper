/**
 * 养号阶段引擎 — 基于飞书文档的养号策略
 * 核心逻辑：根据注册天数推算阶段，返回每日提示
 */

const NurturingEngine = {

    // ============ 阶段定义 ============

    PHASES: {
        justRegistered: { key: 'justRegistered', title: '刚注册', days: [0, 1], risk: 'critical' },
        initialStability: { key: 'initialStability', title: '初步稳定', days: [2, 3], risk: 'high' },
        deviceAdaptation: { key: 'deviceAdaptation', title: '设备适应', days: [4, 5], risk: 'medium' },
        addRecoveryEmail: { key: 'addRecoveryEmail', title: '添加辅助邮箱', days: [6, 8], risk: 'medium' },
        addRecoveryPhone: { key: 'addRecoveryPhone', title: '添加辅助手机', days: [9, 11], risk: 'medium' },
        cleanupOriginal: { key: 'cleanupOriginal', title: '清理原始信息', days: [12, 14], risk: 'low' },
        stable: { key: 'stable', title: '稳定期 ✅', days: [15, 999], risk: 'safe' }
    },

    RISK_META: {
        critical: { label: '极高', icon: '🔴', emoji: '⚠️' },
        high: { label: '高', icon: '🟠', emoji: '⚠️' },
        medium: { label: '中', icon: '🟡', emoji: '⚡' },
        low: { label: '低', icon: '🟢', emoji: '✅' },
        safe: { label: '安全', icon: '🟩', emoji: '🎉' }
    },

    // ============ 核心方法 ============

    /** 计算账号存活天数 */
    daysSince(purchaseDate) {
        const now = new Date();
        const purchase = new Date(purchaseDate);
        const diffMs = now - purchase;
        return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    },

    /** 获取当前阶段 */
    currentPhase(purchaseDate) {
        const days = this.daysSince(purchaseDate);
        if (days <= 1) return this.PHASES.justRegistered;
        if (days <= 3) return this.PHASES.initialStability;
        if (days <= 5) return this.PHASES.deviceAdaptation;
        if (days <= 8) return this.PHASES.addRecoveryEmail;
        if (days <= 11) return this.PHASES.addRecoveryPhone;
        if (days <= 14) return this.PHASES.cleanupOriginal;
        return this.PHASES.stable;
    },

    /** 进度百分比 (0~100) */
    progressPercent(purchaseDate) {
        const days = this.daysSince(purchaseDate);
        if (days >= 15) return 100;
        return Math.min(Math.round((days / 15) * 100), 100);
    },

    /** 进度描述 */
    progressDescription(purchaseDate) {
        const days = this.daysSince(purchaseDate);
        const phase = this.currentPhase(purchaseDate);
        const riskMeta = this.RISK_META[phase.risk];
        if (days >= 15) return `已完成养号，稳定运行第 ${days} 天`;
        return `第 ${days} 天 · ${phase.title} · 风险${riskMeta.label}`;
    },

    // ============ 每日提示 ============

    /** 今日建议操作 */
    recommendations(phaseKey) {
        const tips = {
            justRegistered: [
                '保持登录状态，不做任何操作',
                '确保 VPN/IP 稳定'
            ],
            initialStability: [
                'Google 搜索当地新闻/天气',
                'YouTube 观看非敏感内容的短视频',
                '保持浏览器指纹一致（使用同一浏览器）'
            ],
            deviceAdaptation: [
                '可在另一台设备以相同 VPN 节点登录',
                '在 Google Keep/Docs 创建简短笔记',
                '在安全中心确认新设备已被识别',
                '不要同时在多台设备登录'
            ],
            addRecoveryEmail: [
                '前往「个人信息」→「联系信息」添加辅助邮箱',
                '保留原有的虚拟手机号/邮箱',
                '继续保持稳定的登录环境'
            ],
            addRecoveryPhone: [
                '添加您本人的手机号（国内手机号可用）',
                '如果手机号添加成功，可准备开启二步验证',
                '保持 IP 稳定'
            ],
            cleanupOriginal: [
                '可以修改密码（确认手机号/邮箱验证正常后）',
                '确认自己的验证手段稳定后移除原始辅助邮箱',
                '进入常态化使用'
            ],
            stable: [
                '账号已进入稳定期 🎉',
                '可进行日常正常使用',
                '建议定期登录保持活跃'
            ]
        };
        return tips[phaseKey] || [];
    },

    /** 今日禁忌操作 */
    warnings(phaseKey) {
        const warns = {
            justRegistered: [
                '🚫 不要更改任何设置',
                '🚫 不要添加/删除辅助信息',
                '🚫 不要切换 IP 或 VPN 节点'
            ],
            initialStability: [
                '🚫 坚决不更改密码',
                '🚫 不添加/删除辅助信息',
                '🚫 不接触安全设置'
            ],
            deviceAdaptation: [
                '🚫 不要同时多台设备登录',
                '🚫 不要改密码',
                '🚫 不要大批量同步 Google Drive'
            ],
            addRecoveryEmail: [
                '🚫 不要删除原有信息',
                '🚫 不要改密码',
                '🚫 不要频繁切换 IP'
            ],
            addRecoveryPhone: [
                '🚫 不要删除原有信息',
                '🚫 不要使用免费/共用 IP 节点'
            ],
            cleanupOriginal: [
                '⚠️ 确认验证手段稳定后再操作',
                '⚠️ 修改密码时确保使用稳定 IP'
            ],
            stable: []
        };
        return warns[phaseKey] || [];
    },

    /** 黄金准则 */
    goldenRules(riskLevel) {
        const rules = [
            '保持 IP 稳定性 — 操作安全设置时用同一 IP',
            '固定设备与浏览器 — 前两周不频繁更换终端',
            '先添加后删除 — 先加自己的信息再删原始信息'
        ];
        if (riskLevel === 'critical' || riskLevel === 'high') {
            rules.push('严禁高风险行为 — 不改密码、不动支付、不批量同步');
        }
        return rules;
    },

    /** 里程碑列表 */
    milestones(account) {
        const days = this.daysSince(account.purchaseDate);
        return [
            { label: '初步稳定（第 2-3 天）', done: days >= 3 },
            { label: '设备适应（第 4-5 天）', done: days >= 5 },
            { label: '辅助邮箱已添加', done: !!account.recoveryEmailAdded, field: 'recoveryEmailAdded' },
            { label: '辅助手机号已添加', done: !!account.recoveryPhoneAdded, field: 'recoveryPhoneAdded' },
            { label: '密码已修改', done: !!account.passwordChanged, field: 'passwordChanged' },
            { label: '原始信息已清理', done: !!account.originalInfoRemoved, field: 'originalInfoRemoved' }
        ];
    },

    // ============ 操作链接 ============

    /** 所有可用链接（带 field 的为核心操作，完成后可隐藏） */
    ALL_LINKS: {
        deviceActivity: { label: '登出非你的设备', icon: '🖥️', url: 'https://myaccount.google.com/device-activity' },
        recoveryEmail: { label: '添加恢复邮箱', icon: '📧', url: 'https://myaccount.google.com/recovery/email', field: 'recoveryEmailAdded' },
        twoFactor: { label: '修改 2FA', icon: '🔑', url: 'https://myaccount.google.com/two-step-verification/authenticator' },
        phoneNumber: { label: '添加验证手机号', icon: '📱', url: 'https://myaccount.google.com/two-step-verification/phone-numbers', field: 'recoveryPhoneAdded' },
        passkeys: { label: '添加通行密钥', icon: '🪪', url: 'https://myaccount.google.com/signinoptions/passkeys' },
        changePassword: { label: '修改密码', icon: '🔒', url: 'https://myaccount.google.com/signinoptions/password', field: 'passwordChanged' }
    },

    /**
     * 根据阶段返回当前可执行的操作链接
     * @param {string} phaseKey - 阶段 key
     * @param {object} account - 账号对象，用于过滤已完成的核心操作
     */
    actionLinks(phaseKey, account) {
        const all = {
            justRegistered: [],
            initialStability: [],
            deviceAdaptation: [
                this.ALL_LINKS.deviceActivity
            ],
            addRecoveryEmail: [
                this.ALL_LINKS.recoveryEmail,
                this.ALL_LINKS.deviceActivity
            ],
            addRecoveryPhone: [
                this.ALL_LINKS.phoneNumber,
                this.ALL_LINKS.twoFactor,
                this.ALL_LINKS.deviceActivity
            ],
            cleanupOriginal: [
                this.ALL_LINKS.changePassword,
                this.ALL_LINKS.passkeys,
                this.ALL_LINKS.twoFactor,
                this.ALL_LINKS.phoneNumber,
                this.ALL_LINKS.recoveryEmail,
                this.ALL_LINKS.deviceActivity
            ],
            stable: [
                this.ALL_LINKS.changePassword,
                this.ALL_LINKS.passkeys,
                this.ALL_LINKS.twoFactor,
                this.ALL_LINKS.phoneNumber,
                this.ALL_LINKS.recoveryEmail,
                this.ALL_LINKS.deviceActivity
            ]
        };
        const links = all[phaseKey] || [];

        // 过滤掉已完成的核心操作
        if (account) {
            return links.filter(link => !link.field || !account[link.field]);
        }
        return links;
    }
};
