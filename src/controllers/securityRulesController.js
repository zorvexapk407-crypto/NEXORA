import {
  getSecurityRules,
  updateSecurityRules,
  validateSecurityRules
} from '../services/securityRulesService.js';

export function getProjectSecurityRules(req, res, next) {
  try {
    const result = getSecurityRules(
      Number(req.user.sub),
      req.params.projectKey
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.json({
      success: true,
      securityRules: result
    });
  } catch (error) {
    next(error);
  }
}

export function putProjectSecurityRules(req, res, next) {
  try {
    const rules = req.body?.rules;

    if (!validateSecurityRules(rules)) {
      return res.status(400).json({
        success: false,
        error: 'Rules must contain exactly read, create, update and delete Boolean values.'
      });
    }

    const result = updateSecurityRules(
      Number(req.user.sub),
      req.params.projectKey,
      rules
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Security rules updated successfully.',
      securityRules: result
    });
  } catch (error) {
    next(error);
  }
}

console.log('NEXORA SECURITY RULES CONTROLLER: READY');
