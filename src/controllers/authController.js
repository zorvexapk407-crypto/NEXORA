import { signupSchema, loginSchema } from '../auth/validation.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { generateToken } from '../auth/token.js';
import { createUser, findUserByEmail } from '../database/users.js';

export async function signup(req, res) {
  const validation = signupSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      error: 'Invalid signup details.'
    });
  }

  const { email, password } = validation.data;

  try {
    const passwordHash = await hashPassword(password);
    const user = createUser(email, passwordHash);

    if (!user) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists.'
      });
    }

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        created_at: user.created_at
      },
      token
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: 'Unable to create account.'
    });
  }
}

export async function login(req, res) {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      error: 'Invalid login details.'
    });
  }

  const { email, password } = validation.data;

  try {
    const user = findUserByEmail(email);

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password.'
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        created_at: user.created_at
      },
      token
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: 'Unable to login.'
    });
  }
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: {
      id: Number(req.user.sub),
      email: req.user.email
    }
  });
}
