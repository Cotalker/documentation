module.exports = {
  getting_started: [  // Basic 
    'getting_started/intro_overview',
    'getting_started/basic_overview',
    'documentation/client/basic_concepts',
    {
      type: 'category',
      label: 'Accessing the Platform',
      collapsed: true,
      items: [
        'documentation/client/platform_access/system_requirements',
        'documentation/client/platform_access/first_steps',
      ]
    },
    {
      type: 'category',
      label: 'Platform User Interface',
      collapsed: true,
      items: [
        'documentation/client/layout',
        'documentation/client/main_menu',
        'documentation/client/groups',
        'documentation/client/channels'
      ]
    },
    {
      type: 'category',
      label: 'Basic Tools',
      collapsed: true,
      items: [
        'documentation/client/client_search',
        'documentation/client/actions_button',
      ]
    },
    {
      type: 'category',
      label: 'Surveys',
      collapsed: true,
      items: [
        'documentation/client/surveys/access',
        'documentation/client/surveys/automations',
        'documentation/client/surveys/dynamic',
        'documentation/client/surveys/location',
      ]
    },
    {
      type: 'category',
      label: 'Tasks',
      link: {
        type: 'doc',
        id: 'documentation/client/tasks/overview',
      },
      items: [
        'documentation/client/tasks/taskview',
        'documentation/client/tasks/group_view',
        {
          type: 'category',
          label: 'Task Workspace',
          link: {
            type: 'doc',
            id: 'documentation/client/tasks/task_workspace',
          },
          items: [
            'documentation/client/tasks/task_chat',
            'documentation/client/tasks/task_details'
          ],
          collapsed: true
        },
        'documentation/client/tasks/create_update_task',
        'documentation/client/tasks/filter_tasks',
        'documentation/client/tasks/bulk_actions'
      ]
    },
    'documentation/client/surveys/bulkloader',
    'documentation/client/database',
    'documentation/client/documentation_view',
    'documentation/client/dashboard',
    'documentation/client/reports',
  ],
  documentation: [ // Advanced Concepts
    'documentation/documentation_overview',
    'documentation/admin_basic_concepts',
    {
      type: 'category',
      label: 'Administrative Panel',
      items: [
        'documentation/admin/admin_overview',
        {
          type: 'category',
          label: 'Sections',
          items: [
            {
              type: 'category',
              label: 'Workflows',
              items: [
                'documentation/admin/workflows/admin_workflow_overview',
                'documentation/admin/workflows/settings_panels/workflowgroup-create-edit',
                'documentation/admin/workflows/settings_panels/workflowgroup_channels',
                'documentation/admin/workflows/settings_panels/create_edit_state',
                'documentation/admin/workflows/admin_workflow_required_survey',
                'documentation/admin/workflows/admin_workflow_public_survey',
              ],
              collapsed: true,
            },
            'documentation/admin/admin_links',
            {
              type: 'category',
              label: 'Groups',
              items: [
                'documentation/admin/groups/overview_groups',
                'documentation/admin/groups/admin_groups',
                'documentation/admin/groups/admin_channels',
              ],
              collapsed: true,
            },
            'documentation/admin/admin_categories',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Data',
          items: [
            {
              type: 'category',
              label: 'Database',
              link: {
                type: 'doc',
                id: 'documentation/admin/database/admin_database_overview',
              },
              items: [
                'documentation/admin/database/admin_collections',
                {
                  type: 'category',
                  label: 'Elements',
                  link: {
                      type: 'doc',
                      id: 'documentation/admin/database/admin_elements'
                    },
                  items: [
                    'documentation/admin/database/asset_create',
                    {
                      type: 'category',
                      label: 'Asset Viewer',
                      link: {
                        type: 'doc',
                        id: 'documentation/admin/database/asset_viewer',
                      },
                      items: [
                        'documentation/admin/database/asset_qr',
                        {
                          type: 'doc',
                          id: 'documentation/admin/database/asset_reports_actions',
                          label: 'Reports & Actions',
                        },
                        'documentation/admin/database/asset_edit'
                      ],
                      collapsed: true,
                    }
                  ],
                  collapsed: true
                }
              ],
              collapsed: true,
            },
            {
              type: 'category',
              label: 'Surveys',
              link: {
                type: 'doc',
                id: 'documentation/admin/survey/survey_overview',
              },
              items: [
                'documentation/admin/survey/settings',
                'documentation/admin/survey/edit_template',
                {
                  type: 'category',
                  label: 'Components',
                  link: {
                    type: 'doc',
                    id: 'documentation/admin/survey/components_overview',
                  },
                  items: [
                    {
                      type: 'autogenerated',
                      dirName: 'documentation/admin/survey/components',
                    },
                  ]
                }
              ],
              collapsed: true,
            },
            
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Company',
          items: [
            'documentation/admin/users',
            'documentation/admin/admin_jobtitles',
            'documentation/admin/admin_company',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Automations',
          items: [
            'documentation/admin/admin_bots',
            'documentation/admin/admin_scheduler',
            'documentation/automation/automation_log',
            'documentation/admin/routines',
            'documentation/admin/admin_webhooks',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Security',
          items: [
            'documentation/admin/admin_accessrole',
            'documentation/admin/admin_token',
            'documentation/admin/admin_auditlogs',
          ],
          collapsed: true,
        },
      ],
      collapsed: true,
    },
    {
      type: 'category',
      label: 'Automation Tools',
      items: [
        'documentation/automation/admin_routine',
        'documentation/automation/existing_routines',
        'documentation/automation/sla',
      ],
      collapsed: true,
    },
    {
      type: 'category',
      label: 'COTLang Guide',
      link: {
        type: 'doc',
        id: 'documentation/automation/cotlang/admin_cotlang'
      },
      items: [
        'documentation/automation/cotlang/cotlang_guide',
        'documentation/automation/cotlang/triggers_and_contexts',
        'documentation/automation/cotlang/extract_survey_element'
      ],
      collapsed: true,
    },

    {
      type: 'category',
      label: 'Special Configurations',
      items: [
        'documentation/admin/special_configurations/azure_config',
      ],
      collapsed: true,
    },
   ],
  tutorials: [
    'tutorials/tutorial_overview',
    {
      type: 'category',
      label: 'Basic',
      items: [
        'tutorials/basic/configure_company',
        'tutorials/basic/create_accessroles',
        'tutorials/basic/create_user',
        'tutorials/basic/create_database',
        'tutorials/basic/create_group',
        'tutorials/basic/create_survey',
        'tutorials/basic/create_bot',
        'tutorials/basic/create_state_machines',
        'tutorials/basic/tutorial_taskview',

      ],
      collapsed: false,
    },
    {
      type: 'category',
      label: 'Intermediate',
      items: [
        'tutorials/intermediate/create_cmd_bot',
        'tutorials/intermediate/create_survey_sm',
        'tutorials/intermediate/create_survey_bot',
        'tutorials/intermediate/isCommanded',
        'tutorials/intermediate/sla',
        'tutorials/intermediate/tutorial_scheduler',
      ],
      collapsed: false,
    },
    {
      type: 'category',
      label: 'Advanced',
      items: [
        'tutorials/advanced/project_manager',
        'tutorials/advanced/tutorial_approval_flow',
        'tutorials/advanced/cutomizebot',
      ],
      collapsed: false,
    }
  ],
  developer: [ // Developer
    'developer/developer_overview',
    {
      type: 'category',
      label: 'DevTools',
      collapsed: true,
      items: [
        'documentation/automation/code_editor',
        {
          type: 'category',
          label: 'Survey Automations',
          items: [
            'documentation/automation/surveys/question_exec',
            'documentation/automation/surveys/survey_editable_code',
            'documentation/automation/surveys/survey_hidden_code',
          ]
        },
      ]
    },
    {
      type: 'category',
      label: 'CLI (cotctl)',
      link: {
        type: 'doc',
        id: 'developer/cli/overview',
      },
      collapsed: true,
      items: [
        'developer/cli/installation',
        'developer/cli/authentication',
        'developer/cli/demo-company',
        {
          type: 'category',
          label: 'Commands',
          collapsed: true,
          items: [
            'developer/cli/commands/login-logout',
            'developer/cli/commands/profiles',
            'developer/cli/commands/validate',
            'developer/cli/commands/apply',
            'developer/cli/commands/export-import',
            'developer/cli/commands/scaffolding',
            'developer/cli/commands/routines-test',
            'developer/cli/commands/logs',
            'developer/cli/commands/update',
            'developer/cli/commands/release-notes',
          ],
        },
        {
          type: 'category',
          label: 'Resource YAML reference',
          collapsed: true,
          items: [
            {
              type: 'category',
              label: 'Surveys',
              link: {
                type: 'doc',
                id: 'developer/cli/resources/surveys',
              },
              collapsed: true,
              items: [
                'developer/cli/resources/surveys/question-types',
                'developer/cli/resources/surveys/exec-scripting',
                'developer/cli/resources/surveys/logic-and-validation',
                'developer/cli/resources/surveys/complete-example',
              ],
            },
            {
              type: 'category',
              label: 'Workflows',
              link: {
                type: 'doc',
                id: 'developer/cli/resources/workflows',
              },
              collapsed: true,
              items: [
                'developer/cli/resources/workflows/merge-semantics',
                'developer/cli/resources/workflows/cotlang',
                'developer/cli/resources/workflows/immutability-and-versioning',
                'developer/cli/resources/workflows/complete-example',
              ],
            },
            'developer/cli/resources/bots',
            'developer/cli/resources/bot-types',
            'developer/cli/resources/routines',
            'developer/cli/resources/slas',
            'developer/cli/resources/schedules',
            'developer/cli/resources/properties',
            'developer/cli/resources/property-types',
            'developer/cli/resources/roles',
            'developer/cli/resources/users',
            'developer/cli/resources/jobtitles',
            'developer/cli/resources/webhooks',
          ],
        },
        {
          type: 'category',
          label: 'Workflow bots',
          link: {
            type: 'doc',
            id: 'developer/cli/workflow-bots/index',
          },
          collapsed: true,
          items: [
            'developer/cli/workflow-bots/flow-control',
            'developer/cli/workflow-bots/data-extraction',
            'developer/cli/workflow-bots/network-and-code',
            'developer/cli/workflow-bots/actions-tasks-and-channels',
            'developer/cli/workflow-bots/actions-messaging-and-surveys',
            'developer/cli/workflow-bots/actions-data-and-integrations',
          ],
        },
        'developer/cli/data-models',
        'developer/cli/tutorials',
        'developer/cli/troubleshooting',
        'developer/cli/ci-cd',
        'developer/cli/ai-authoring',
        'developer/cli/skills',
        'developer/cli/mcp-integration',
        'developer/cli/release-notes',
      ],
    },
    {
      type: 'category',
      label: 'API Reference',
      link: {
        type: 'doc',
        id: 'documentation/api/overview_api',
      },
      collapsed: true,
      items: [
        'documentation/api/auth',
        {
          type: 'category',
          label: 'Automations',
          items: [
            'documentation/api/automations/bots',
            'documentation/api/automations/scheduler',
            'documentation/api/automations/pbscripts',
            'documentation/api/automations/webhooks',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Company & Users',
          items: [
            'documentation/api/company',
            'documentation/api/users/users',
            'documentation/api/users/accessroles',
            'documentation/api/users/jobtitles',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Database',
          items: [
            'documentation/api/databases/property_types',
            'documentation/api/databases/properties',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Groups & Messages',
          items: [
            'documentation/api/communication/channels',
            'documentation/api/communication/messages',
            'documentation/api/communication/groups',
            'documentation/api/communication/files',
          ],
          collapsed: true,
        },
        'documentation/api/notes/notes',
        'documentation/api/search',
        {
          type: 'category',
          label: 'Survey Forms',
          items: [
            'documentation/api/surveys/surveys',
            'documentation/api/surveys/survey_chats',
            'documentation/api/surveys/questions',
            'documentation/api/surveys/answers',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: 'Workflows & Tasks',
          items: [
            'documentation/api/tasks/tasks',
            'documentation/api/tasks/tasks-v1',
            'documentation/api/tasks/statemachines',
          ],
          collapsed: true,
        }
      ]
    },
    {
      type: 'category',
      label: 'Data Models',
      link: {
        type: 'doc',
        id: 'documentation/models/overview_model',
      },
      collapsed: true,
      items: [
        {
          type: 'category',
          label: '1. Company & Users',
          items: [
            {
              type: 'category',
              label: 'COTCompany',
              link: {
                type: 'doc',
                id: 'documentation/models/company/model_company',
              },
              items: [
                'documentation/models/company/company_branding',
                'documentation/models/company/company_searchengine'
              ],
              collapsed: true
            },
            
            'documentation/models/users/model_users',
            'documentation/models/users/model_jobtitles',
            'documentation/models/users/model_accessroles',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: '2. Groups & Messages',
          items: [
            'documentation/models/communication/model_channels',
            'documentation/models/communication/model_groups',
            'documentation/models/communication/model_messages',
            'documentation/models/communication/model_messageContent',
            'documentation/models/communication/file',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: '3. Survey Forms',
          items: [
            'documentation/models/surveys/model_answers',
            'documentation/models/surveys/model_answer_data',
            'documentation/models/surveys/model_questions',
            'documentation/models/surveys/model_questionContentType',
            'documentation/models/surveys/model_questionExec',
            'documentation/models/surveys/model_surveys',
            'documentation/models/surveys/model_surveychats',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: '4. Database',
          items: [
            'documentation/models/databases/model_properties',
            'documentation/models/databases/model_propertytypes',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: '5. Tasks & Workflows',
          items: [
            'documentation/models/tasks/model_sla',
            'documentation/models/tasks/model_state',
            'documentation/models/tasks/model_statemachine',
            'documentation/models/tasks/model_tasks',
            'documentation/models/tasks/model_taskgroup',
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: '6. Automations',
          items: [
            'documentation/models/automations/model_bots',
            'documentation/models/automations/model_parametrizedbot',
            'documentation/models/automations/model_pbscripts',
            'documentation/models/automations/model_scheduler',
            {
              type: 'category',
              label: 'Webhooks',
              items: [
                'documentation/models/webhooks/event',
                'documentation/models/webhooks/survey_execution',
                'documentation/models/webhooks/webhook',
                'documentation/models/webhooks/webhooklog',
              ],
              collapsed: true,
            },
          ],
          collapsed: true,
        },
        {
          type: 'category',
          label: '7. Search',
          items: [
            'documentation/models/search/searchengine',
            'documentation/models/search/searchresult'
          ],
          collapsed: true,
        },
        'documentation/models/notes/model_notes'
      ]
    },
    {
      type: 'category',
      label: 'BI & SQL',
      link: {
        type: 'doc',
        id: 'documentation/sql_bi/overview',
      },
      collapsed: true,
      items: [
        'documentation/sql_bi/model',
      ]
    },
    'documentation/admin/special_configurations/branding',
  ],
  support: [ // Support
    'support/support_overview',
    // 'support/commercial',
    // 'support/technical',
    // 'support/bug_report',
    // 'support/feature_request',
    // 'support/report_abuse',
  ],
  products: [
    {
      type: 'category',
      label: 'Products Overview',
      link: {
        type: 'doc',
        id: 'products/products_overview'
      },
      items: [
        {
          type: 'category',
          label: 'Corrective Maintenance',
          link: {
            type: 'doc',
            id: 'products/corrective_maintenance/landing/overview',
          },
          collapsed: true,
          collapsible: true,
          items: [
            'products/corrective_maintenance/user_types/overview',
            {
              type: 'category',
              label: 'Actions & Forms',
              link: {
                type: 'doc',
                id: 'products/corrective_maintenance/actions/overview'
              },
              items: [
                'products/corrective_maintenance/actions/create_notification',
                'products/corrective_maintenance/actions/wo_create',
                'products/corrective_maintenance/actions/wo_accept',
                'products/corrective_maintenance/actions/wo_close',
                'products/corrective_maintenance/actions/wo_validate',
                'products/corrective_maintenance/actions/wo_feedback',
                'products/corrective_maintenance/actions/wo_fast_close',
                'products/corrective_maintenance/actions/wo_reject_request',
                'products/corrective_maintenance/actions/wo_reject_accept',
              ],
              collapsed: true
            },
            {
              type: 'category',
              label: 'Configure Master Data',
              link: {
                type: 'doc',
                id: 'products/corrective_maintenance/master_data/overview',
              },
              collapsed: true,
              collapsible: true,
              items: [
                'products/corrective_maintenance/master_data/workstation',
                'products/corrective_maintenance/master_data/users',
                'products/corrective_maintenance/master_data/job_title',
                'products/corrective_maintenance/master_data/rol',
                'products/corrective_maintenance/master_data/failure_catalog',
                'products/corrective_maintenance/master_data/failure_symptoms',
                'products/corrective_maintenance/master_data/failure_cause',
                'products/corrective_maintenance/master_data/failure_priority',
                'products/corrective_maintenance/master_data/equipment_sector',
                'products/corrective_maintenance/master_data/equipment_family',
                'products/corrective_maintenance/master_data/equipment_category',
                'products/corrective_maintenance/master_data/asset_class',
                'products/corrective_maintenance/master_data/checklist',
                'products/corrective_maintenance/master_data/center_type',
                'products/corrective_maintenance/master_data/center',
                'products/corrective_maintenance/master_data/equipment',
                'products/corrective_maintenance/master_data/equipment_condition',
                'products/corrective_maintenance/master_data/material',
                'products/corrective_maintenance/master_data/service'
              ]
            },
            {
              type: 'category',
              label: 'Reports',
              link: {
                type: 'doc',
                id: 'products/corrective_maintenance/reports/overview',
              },
              items: [
                'products/corrective_maintenance/reports/asset_report',
                'products/corrective_maintenance/reports/maintenance_report',
              ]
            }
          ]
        },
        {
          type: 'category',
          label: 'Cotalker Forms',
          link: {
            type: 'doc',
            id: 'products/forms/overview',
          },
          collapsed: true,
          collapsible: true,
          items: [
            {
              type: 'category',
              label: 'Tasks',
              link: {
                type: 'doc',
                id: 'products/forms/tasks/overview',
              },
              collapsed: true,
              collapsible: true,
              items: [
                'products/forms/tasks/task_create',
                'products/forms/tasks/task_execute',
                'products/forms/tasks/task_validate'
              ]
            },
            {
              type: 'category',
              label: 'Configuration',
              link: {
                type: 'doc',
                id: 'products/forms/configuration/overview',
              },
              collapsed: true,
              collapsible: true,
              items: [
                {
                  type: 'category',
                  label: 'Users',
                  link: {
                    type: 'doc',
                    id: 'products/forms/configuration/users/overview',
                  },
                  collapsed: true,
                  collapsible: true,
                  items: [
                    'products/forms/configuration/users/create_user',
                    'products/forms/configuration/users/user_types',
                    'products/forms/configuration/users/deactivate_user'
                  ]
                },
                {
                  type: 'category',
                  label: 'Location',
                  link: {
                    type: 'doc',
                    id: 'products/forms/configuration/locations/overview',
                  },
                  collapsed: true,
                  collapsible: true,
                  items: [
                    'products/forms/configuration/locations/location_create',
                    'products/forms/configuration/locations/location_edit',
                  ]
                },
                {
                  type: 'category',
                  label: 'Forms',
                  link: {
                    type: 'doc',
                    id: 'products/forms/configuration/forms/overview',
                  },
                  collapsed: true,
                  collapsible: true,
                  items: [
                    'products/forms/configuration/forms/form_create',
                    'products/forms/configuration/forms/form_edit'
                  ]
                },
              ]
            },
            'products/forms/reports/overview',
            'products/forms/dashboard/overview',
          ],
        },
        'products/preventive_maintenance/pm_overview',
        'products/work_order_product/wo_overview',
        'products/purchase_order_product/po_overview',
        'products/service_orders/so_overview',
        'products/service_quotations/sq_overview'
      ],
      collapsed: false,
      collapsible: false,
    },
  ],
}
