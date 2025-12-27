"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import { Field, FieldGroup, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import Link from "next/link";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { hasRole, ROLE } from "@/lib/auth/rbac";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function LoginForm({ className, ...props }) {
  const [usernameOremail, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  async function CustomerLogin(e) {
    e.preventDefault();

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        body: JSON.stringify({ usernameOremail, password })
      });

      const result = await res.json();

      if (res.ok) {
        const isRole = hasRole(result?.output?.record, ROLE.CUSTOMER);
        if (isRole) {
          toast.success("Login Successfull")
          router.push("/customer/dashboard");
        }
      } else {
        toast.error("Login UnSuccessfull Check Credentials");
      }
    } catch (err) {
      console.error("Error UnSuccessfull Login", err);
      toast.error("Error Login UnSuccessfull", err);
    }
  }

  return (
    <form className={cn("flex flex-col gap-6", className)} {...props}>
      <Tabs defaultValue="customer">
        <TabsList className={"w-full"}>
          <TabsTrigger value="customer">Customer</TabsTrigger>
          <TabsTrigger value="merchant">Merchant</TabsTrigger>
        </TabsList>
        <TabsContent value="customer">
          <FieldGroup>
            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="text-2xl font-bold">Login to your account</h1>
              <p className="text-muted-foreground text-sm text-balance">
                Enter Customer credentials below to login to your account
              </p>
            </div>
            <Field>
              <FieldLabel htmlFor="usernameOremail">Username Or Email</FieldLabel>
              <Input
                id="usernameOremail"
                type="text"
                placeholder="acc@email.com"
                required
                onChange={(e) => { setEmail(e.target.value) }}
              />
            </Field>
            <Field>
              <div className="flex items-center">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  href={'/forgot-password'}
                  className="ml-auto text-sm underline-offset-4 hover:underline"
                >Forgot your password?</Link>
              </div>
              <Input
                id="password"
                type={'password'}
                required
                onChange={(e) => { setPassword(e.target.value) }}
              />
            </Field>
            <Field>
              <Button onClick={CustomerLogin}>Login</Button>
            </Field>
            <Field>
              <Button variant="outline">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                  <path
                    d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                    fill="currentColor"
                  />
                </svg>
                Login with Google
              </Button>
            </Field>
          </FieldGroup>
        </TabsContent>
        <TabsContent value="merchant">
          <FieldGroup>
            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="text-2xl font-bold">Login to your account</h1>
              <p className="text-muted-foreground text-sm text-balance">
                Enter Merchant credentials below to login to your account
              </p>
            </div>
            <Field>
              <FieldLabel htmlFor="usernameOremail">Username Or Email</FieldLabel>
              <Input
                id="usernameOremail"
                type="text"
                placeholder="acc@email.com"
                required
                onChange={(e) => { setEmail(e.target.value) }}
              />
            </Field>
            <Field>
              <div className="flex items-center">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  href={'/forgot-password'}
                  className="ml-auto text-sm underline-offset-4 hover:underline"
                >Forgot your password?</Link>
              </div>
              <Input
                id="password"
                type={'password'}
                required
                onChange={(e) => { setPassword(e.target.value) }}
              />
            </Field>
            <Field>
              <Button type="submit">Login</Button>
            </Field>
            <Field>
              <Button variant="outline">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                  <path
                    d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                    fill="currentColor"
                  />
                </svg>
                Login with Google
              </Button>
            </Field>
          </FieldGroup>
        </TabsContent>
      </Tabs>
    </form >
  );
}

