<?php
declare(strict_types=1);

class AuthController
{
    public function register(array $body): void
    {
        $username = trim((string) ($body['username'] ?? ''));
        $email    = trim((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        $errors = $this->validateRegistration($username, $email, $password);
        if (!empty($errors)) {
            Response::error('Donnees invalides.', 422, $errors);
        }

        if (User::findByEmail($email) !== null) {
            Response::error('Cet email est deja utilise.', 409);
        }
        if (User::findByUsername($username) !== null) {
            Response::error('Ce nom d\'utilisateur est deja pris.', 409);
        }

        $user = User::create($username, $email, $password);
        Session::setUser($user->id, $user->username, $user->email);
        Response::success($user->toArray(), 201);
    }

    public function login(array $body): void
    {
        $email    = trim((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        if ($email === '' || $password === '') {
            Response::error('Email et mot de passe requis.', 422);
        }

        $user = User::findByEmail($email);
        if ($user === null || !$user->verifyPassword($password)) {
            Response::error('Identifiants incorrects.', 401);
        }

        Session::setUser($user->id, $user->username, $user->email);
        Response::success($user->toArray());
    }

    public function logout(): void
    {
        Session::destroy();
        Response::success(['logged_out' => true]);
    }

    public function me(): void
    {
        $user = Session::currentUser();
        if ($user === null) {
            Response::error('Non authentifie.', 401);
        }
        Response::success($user);
    }

    private function validateRegistration(string $username, string $email, string $password): array
    {
        $errors = [];
        if (strlen($username) < 3 || strlen($username) > 50) {
            $errors['username'] = 'Le nom d\'utilisateur doit faire entre 3 et 50 caracteres.';
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Email invalide.';
        }
        if (strlen($password) < 6) {
            $errors['password'] = 'Le mot de passe doit faire au moins 6 caracteres.';
        }
        return $errors;
    }
}
