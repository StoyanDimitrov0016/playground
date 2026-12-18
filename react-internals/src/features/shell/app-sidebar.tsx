import { Link, useRouterState } from "@tanstack/react-router";

import { CHAPTER_GROUPS, CHAPTERS } from "~/content/chapters";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "~/ui/sidebar";

/** The table of contents: every chapter, grouped in reading order. */
export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader className="px-4 pt-4">
        <Link
          to="/"
          onClick={() => setOpenMobile(false)}
          className="flex items-baseline gap-2 whitespace-nowrap"
        >
          <span className="text-ink font-semibold">Inside React</span>
          <span className="text-faint font-mono text-[11px]">19.x</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {CHAPTER_GROUPS.map((group) => (
          <SidebarGroup key={group.id}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {CHAPTERS.filter((chapter) => chapter.group === group.id).map((chapter) => (
                <SidebarMenuItem key={chapter.to}>
                  <SidebarMenuButton
                    render={<Link to={chapter.to} onClick={() => setOpenMobile(false)} />}
                    isActive={chapter.to === pathname}
                  >
                    <span className="text-faint font-mono text-xs">{chapter.number}</span>
                    <span>{chapter.short}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
