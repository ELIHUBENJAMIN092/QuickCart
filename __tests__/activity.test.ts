import { logActivity } from "../lib/activity";

function fakeSupabase(result: { error: unknown } = { error: null }) {
  const insert = jest.fn().mockResolvedValue(result);
  const from = jest.fn(() => ({ insert }));
  return { supabase: { from } as never, from, insert };
}

describe("registro de actividad", () => {
  it("guarda quién hizo la acción, el área y la descripción", async () => {
    const { supabase, from, insert } = fakeSupabase();

    await logActivity(supabase, { id: "u1", email: "benjamin@example.com" }, {
      area: "productos",
      action: "crear",
      description: "el producto «Impresora»",
    });

    expect(from).toHaveBeenCalledWith("admin_activity");
    expect(insert).toHaveBeenCalledWith({
      actor_id: "u1",
      actor_email: "benjamin@example.com",
      area: "productos",
      action: "crear",
      description: "el producto «Impresora»",
    });
  });

  it("recorta descripciones demasiado largas", async () => {
    const { supabase, insert } = fakeSupabase();

    await logActivity(supabase, { id: "u1", email: "a@b.co" }, { area: "banner", action: "actualizar", description: "x".repeat(500) });

    expect(insert.mock.calls[0][0].description).toHaveLength(300);
  });

  it("no registra nada si no hay sesión", async () => {
    const { supabase, from } = fakeSupabase();

    await logActivity(supabase, null, { area: "banner", action: "actualizar", description: "el banner" });

    expect(from).not.toHaveBeenCalled();
  });

  it("no interrumpe la operación si el registro falla", async () => {
    const { supabase } = fakeSupabase({ error: { message: "permiso denegado" } });

    await expect(
      logActivity(supabase, { id: "u1", email: "a@b.co" }, { area: "carrusel", action: "crear", description: "la diapositiva" })
    ).resolves.toBeUndefined();
  });
});
