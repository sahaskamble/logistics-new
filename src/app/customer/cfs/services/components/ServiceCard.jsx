'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { customerNav } from "@/lib/constants/navbar";
import Link from "next/link";
import { useState } from "react";

export default function ServiceCard() {

  const [searchInput, setSearchInput] = useState("");

  const filteredNavLink = customerNav[2]?.items?.filter((link) => (
    link.title.includes(searchInput.toLocaleLowerCase())
  ));

  console.log("filter", filteredNavLink)

  return (
    <div className="p-4">
      <div className="pb-6">
        <Input
          type={"text"}
          placeholder="Search Service"
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>
      <div className="grid lg:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-4">
        {filteredNavLink?.map((items, index) => (
          <Card key={index} className={"py-4"}>
            <CardHeader className={""}>
              <div className="flex items-center gap-4">
                {items.icon && <items.icon className="w-8 h-8" />}
                <span>{items.title}</span>
              </div>
            </CardHeader>
            <CardContent className={"w-full"}>
              <Button asChild className={"w-full"}>
                <Link href={`${items.url}`}>View Service</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

