import {
  createProject,
  getUserProjects,
  findProjectByKey,
  updateProject,
  deleteProject
} from '../services/projectService.js';

export function postProject(req, res, next) {
  try {
    const name = req.body.name?.trim();

    if (!name || name.length > 80) {
      return res.status(400).json({
        success: false,
        error: 'Project name must be between 1 and 80 characters.'
      });
    }

    const project = createProject(Number(req.user.sub), name);

    return res.status(201).json({
      success: true,
      project
    });
  } catch (error) {
    next(error);
  }
}

export function listProjects(req, res, next) {
  try {
    const projects = getUserProjects(Number(req.user.sub));

    return res.json({
      success: true,
      projects
    });
  } catch (error) {
    next(error);
  }
}

export function getProject(req, res, next) {
  try {
    const project = findProjectByKey(
      Number(req.user.sub),
      req.params.projectKey
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.json({
      success: true,
      project
    });
  } catch (error) {
    next(error);
  }
}

export function putProject(req, res, next) {
  try {
    const name = req.body.name?.trim();

    if (!name || name.length > 80) {
      return res.status(400).json({
        success: false,
        error: 'Project name must be between 1 and 80 characters.'
      });
    }

    const project = updateProject(
      Number(req.user.sub),
      req.params.projectKey,
      name
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.json({
      success: true,
      project
    });
  } catch (error) {
    next(error);
  }
}

export function removeProject(req, res, next) {
  try {
    const deleted = deleteProject(
      Number(req.user.sub),
      req.params.projectKey
    );

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Project not found.'
      });
    }

    return res.json({
      success: true,
      message: 'Project deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
}
