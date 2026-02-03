async function login(email, password) {
    const result = await apiFetch("/auth/login", {
        method: "POST",
        auth: false,
        body: { email, password },
    });

    setToken(result.data.token);
    return result.data.user;
}
