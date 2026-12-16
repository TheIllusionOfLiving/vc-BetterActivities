
/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { migratePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";
import { createRoot } from "@webpack/common";

import { patchActivityList } from "./patch-helpers/activityList";
import { AccountPanelActivities } from "./patch-helpers/accountPanel";
import { showAllActivitiesComponent } from "./patch-helpers/popout";
import { settings } from "./settings";

migratePluginSettings("BetterActivities", "MemberListActivities");

let accountPanelRoot: ReturnType<typeof createRoot> | undefined;
let accountPanelContainer: HTMLDivElement | undefined;

function mountAccountPanelActivities() {
    if (accountPanelRoot)
        return;

    const container = document.createElement("div");
    container.className = "vc-bactivities-root";

    (document.body ?? document.documentElement).appendChild(container);

    accountPanelContainer = container;
    accountPanelRoot = createRoot(container);

    accountPanelRoot.render(<AccountPanelActivities />);
}

function unmountAccountPanelActivities() {
    accountPanelRoot?.unmount();
    accountPanelRoot = undefined;

    accountPanelContainer?.remove();
    accountPanelContainer = undefined;
}

export default definePlugin({
    name: "BetterActivities",
    description: "Shows activity icons in the member list and allows showing all activities",

    authors: [
        Devs.D3SOX,
        Devs.Arjix,
        Devs.AutumnVN,
        Devs.thororen,
        {
            name: "IllusiuonOfLiving",
            id: 452060690836881408n
        }
    ],

    tags: ["Activity"],
    settings,

    patchActivityList,
    showAllActivitiesComponent,

    start() {
        mountAccountPanelActivities();
    },

    stop() {
        unmountAccountPanelActivities();
    },

    patches: [
        {
            find: '"ActivityStatus"),',
            replacement: [
                {
                    match: /(?<=className:\i,children:\[).*?(?=\i\(.{0,4}\),\i&&)/,
                    replace: "",
                    predicate: () => settings.store.removeGameActivityStatus,
                },
                {
                    match: /(?<=className:\i,children:\[\i\(.{0,15}\),)null.*?tooltipClassName:\i\}\),/,
                    replace: "",
                    predicate: () => settings.store.removeGameActivityStatus,
                },
                {
                    match: /(?<=hideTooltip:.{0,4}}=(\i).*?{}\))\]/g,
                    replace: ",$self.patchActivityList($1)]",
                    predicate: () => settings.store.memberList,
                }
            ],
        },
        {
            find: '"UserProfilePopout");',
            replacement: {
                match: /((\i)=.{0,10}(\i)\.id\).*?)\(0,\i\.jsxs?.{0,150}onClose:\i\}\)(?=.{0,30}userId:\i\.id)/,
                replace: "$1$self.showAllActivitiesComponent({ activity: $2, user: $3 })"
            },
            predicate: () => settings.store.userPopout
        }
    ]
});
