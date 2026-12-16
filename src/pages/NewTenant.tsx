import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage, errorStatus } from "../api/axios";
import { createTenant, getMyTenants } from "../api/tenant";
import { AuthLayout } from "../components/AuthLayout";
import { FormError } from "../components/FormError";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { TextLink } from "../components/ui/TextLink";
import { useMe, useMyTenants } from "../lib/hooks";

/** "Café Nord 2" becomes "cafe-nord-2". */
const toSlug = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-|-$/g, "");

export default function NewTenant() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const isFirst = useMyTenants().data?.tenants.length === 0;
  const [name, setName] = useState("");
  const [editedSlug, setSlug] = useState<string>(); // follows the name until it is edited
  const slug = editedSlug ?? toSlug(name);

  const create = useMutation({
    mutationFn: async () => {
      const tenant = await createTenant(name, slug);
      await queryClient.fetchQuery({ queryKey: ["my-tenants"], queryFn: getMyTenants, staleTime: 0 });
      return tenant;
    },
    onSuccess: (tenant) => navigate(`/t/${tenant.slug}`),
  });
  const taken = errorStatus(create.error) === 409;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  return (
    <AuthLayout
      title={isFirst ? "Create your first tenant" : "Create a tenant"}
      description="One for each product. It has its own users, sign-in page and team."
      footer={
        isFirst ? (
          <p>
            Signed in as {me?.email}. <TextLink to="/logout">Sign out</TextLink>
          </p>
        ) : (
          <TextLink to="/">Cancel</TextLink>
        )
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Name"
          required
          autoFocus
          maxLength={80}
          autoComplete="off"
          placeholder="Northwind Books"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            create.reset();
          }}
        />
        <Field
          label="Slug"
          required
          minLength={2}
          maxLength={60}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          title="Lowercase letters, digits and single hyphens"
          autoComplete="off"
          spellCheck={false}
          value={slug}
          onChange={(event) => {
            setSlug(event.target.value.toLowerCase());
            create.reset();
          }}
          error={taken ? "That slug is already taken." : undefined}
          hint={`Part of the sign-in address: /auth/${slug || "your-slug"}/login. It can't be changed later.`}
        />
        {create.error && !taken && <FormError>{errorMessage(create.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={create.isPending}>
          Create tenant
        </Button>
      </form>
    </AuthLayout>
  );
}
