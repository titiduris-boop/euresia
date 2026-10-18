"use client";

import { UserRound, User, ShieldCheck, Scale, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { LogoutButton } from "@/components/logout-button";

export function AppUserMenu({isAdmin=false}:{isAdmin?:boolean}) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon" aria-label="Menu utilisateur">
        <UserRound aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={4}>
      <DropdownMenuItem asChild><Link href="/jeu/profil"><User aria-hidden="true" />Mon profil</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/confidentialite"><ShieldCheck aria-hidden="true" />Confidentialité</Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/mentions-legales"><Scale aria-hidden="true" />Mentions légales</Link></DropdownMenuItem>
      {isAdmin && <DropdownMenuItem asChild><Link href="/admin"><LayoutDashboard aria-hidden="true" />Administration</Link></DropdownMenuItem>}
      <LogoutButton menuItem />
    </DropdownMenuContent>
  </DropdownMenu>;
}
