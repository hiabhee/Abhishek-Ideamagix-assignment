/// <reference types="cypress" />

describe('Lecture scheduling', () => {
  it('loads the sign-in form and opens the admin sections', () => {
    cy.intercept('POST', '**/api/login', {
      token: 'test-session',
      account: { role: 'admin', name: 'Admin' },
    });
    cy.intercept('GET', '**/api/admin', {
      courses: [
        { _id: 'c', name: 'Math', level: 'Intro', description: 'Basics' },
      ],
      instructors: [{ _id: 'i', name: 'Alex', username: 'alex' }],
      lectures: [
        { _id: 'l', course: 'c', instructor: 'i', date: '2030-01-01' },
      ],
    });
    cy.visit('/');
    cy.get('[name=username]').type('admin');
    cy.get('[name=password]').type('test-only');
    cy.contains('button', 'Sign in').click();
    cy.contains('button', 'Edit').click();
    cy.get('[name=name]').should('have.value', 'Math');
    cy.contains('button', 'Cancel').click();
    cy.contains('button', 'Archive').should('be.visible');
    cy.contains('button', 'Lectures').click();
    cy.get('[type=search]').type('science');
    cy.contains('No matching lectures.').should('be.visible');
    cy.contains('button', 'Clear filters').click();
    cy.contains('li', 'Alex').should('contain', 'Math');
    cy.contains('button', 'Instructors').click();
    cy.contains('button', 'Edit').click();
    cy.get('[name=username]').should('have.value', 'alex');
    cy.contains('button', 'Deactivate').should('be.visible');
  });
});
