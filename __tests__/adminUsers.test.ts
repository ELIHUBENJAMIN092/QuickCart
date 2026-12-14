import { isValidAdminEmail, normalizeAdminEmail, normalizeAdminName, toAdminView } from "../lib/adminUsers";

describe("usuarios administradores", () => {
  it("normaliza el correo antes de validarlo", () => {
    expect(normalizeAdminEmail("  Persona@Empresa.COM ")).toBe("persona@empresa.com");
    expect(isValidAdminEmail(normalizeAdminEmail(" ana@tienda.ec "))).toBe(true);
  });

  it("rechaza correos sin formato válido", () => {
    expect(isValidAdminEmail("")).toBe(false);
    expect(isValidAdminEmail("sin-arroba.com")).toBe(false);
    expect(isValidAdminEmail("a b@tienda.ec")).toBe(false);
    expect(isValidAdminEmail(`${"a".repeat(250)}@x.co`)).toBe(false);
  });

  it("limita el nombre a 80 caracteres sin espacios sobrantes", () => {
    expect(normalizeAdminName("  Ana  ")).toBe("Ana");
    expect(normalizeAdminName("x".repeat(120))).toHaveLength(80);
    expect(normalizeAdminName(undefined)).toBe("");
  });

  it("expone solo los campos necesarios del perfil", () => {
    expect(toAdminView({ id: "1", name: null, email: "a@b.co", role: "seller", cart_items: [] })).toEqual({
      id: "1",
      name: "",
      email: "a@b.co",
      role: "seller",
    });
  });
});
